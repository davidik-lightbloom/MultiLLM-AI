"""Run the evaluation against the real providers and write a results file.

    python eval/run_eval.py --smoke          # 3 questions, 1 passage: check it works
    python eval/run_eval.py                  # the full run (about 450 model calls)

Conditions, factual questions (one shared instruction, all conditions):
  single:<provider>   each configured provider alone, temperature 0
  ensemble            the product's Fast council: 4 answers, scored, one merge
  candidate_top       the council's own top-scored candidate (does the scorer pick well?)
  candidate_any       at least one council candidate was right (the ceiling a better merge could reach)

Conditions, Check mode: each verifier alone, and the 2- and 3-verifier aggregates,
on claims with known gold labels over fictional passages.

Provider keys are read from vercel-deployment/.env.local into this process only.
They are never printed and never written to the results file. A call that fails
(timeout, rate limit) is recorded as a FAILURE and left out of the comparison
for that question; it is never counted as a wrong answer.
"""

from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ENGINE = ROOT / "vercel-deployment" / "api" / "query-ensemble"
HERE = Path(__file__).resolve().parent
PROVIDER_VARS = ("OPENAI", "GEMINI", "MISTRAL", "GROQ", "OPENROUTER")

INSTRUCTION = "Answer with only the final answer, as briefly as possible. Do not explain.\n\n"
WORKERS = 4
CALL_TIMEOUT = 40


def load_provider_env() -> list[str]:
    """Put the provider variables from .env.local into os.environ. Returns the
    variable NAMES that were set (never values)."""
    names: list[str] = []
    path = ROOT / "vercel-deployment" / ".env.local"
    if path.exists():
        for line in path.read_text(encoding="utf-8", errors="ignore").splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            name, value = line.split("=", 1)
            name = name.strip()
            if name.startswith(PROVIDER_VARS) and "API_KEY" in name and value.strip():
                os.environ[name] = value.strip().strip('"').strip("'")
                names.append(name)
    return names


def git(*args: str) -> str:
    return subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True).stdout.strip()


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--smoke", action="store_true")
    ap.add_argument("--out", default=None)
    ap.add_argument("--max-calls", type=int, default=900, help="stop before exceeding this many model calls")
    args = ap.parse_args()

    key_names = load_provider_env()
    sys.path.insert(0, str(ENGINE))
    sys.path.insert(0, str(HERE))
    import check_engine as ce
    import scoring as sc
    from ai_client import (
        GenerationConfig,
        _call_with_timeout,
        build_ensemble_answer,
        build_provider_stack,
        classify_failure,
    )

    calls = {"n": 0}

    def count(n: int = 1) -> None:
        calls["n"] += n
        if calls["n"] > args.max_calls:
            raise SystemExit(f"stopping: more than {args.max_calls} model calls")

    configured = build_provider_stack(key_policy="pool_fallback")

    # Preflight: only providers that actually answer are run. A provider that is
    # out of quota or unreachable today would otherwise contribute nothing but
    # failures and make every comparison look like it involved more models than
    # it did. Each one is recorded below with the reason it was left out.
    providers, unavailable = [], []
    for p in configured:
        reason = "no answer"
        for _ in range(2):
            count()
            try:
                if str(_call_with_timeout(
                    p.chat, 25, messages=[{"role": "user", "content": "Reply with the single word OK."}],
                    temperature=0.0, gen_p=GenerationConfig(temperature=0.0, max_tokens=200),  # same budget as the real runs
                )).strip():
                    providers.append(p)
                    break
            except Exception as exc:  # noqa: BLE001
                reason = classify_failure(exc)
        else:
            unavailable.append({"name": p.name, "model": p.model, "reason": reason})
    print("usable providers:", [f"{p.name} [{p.model}]" for p in providers])
    print("left out (preflight failed):", unavailable)
    if not providers:
        print("No provider answered; nothing to evaluate.")
        return 2

    factual = json.loads((HERE / "dataset_factual.json").read_text(encoding="utf-8"))["questions"]
    check = json.loads((HERE / "dataset_check.json").read_text(encoding="utf-8"))["passages"]
    if args.smoke:
        factual, check = factual[:3], check[:1]

    # ---------------- factual questions ----------------
    def ask_single(provider, q):
        count()
        t0 = time.time()
        try:
            text = _call_with_timeout(
                provider.chat, CALL_TIMEOUT,
                messages=[{"role": "user", "content": INSTRUCTION + q["q"]}],
                temperature=0.0, gen_p=GenerationConfig(temperature=0.0, max_tokens=200),
            )
            return {"ok": True, "text": str(text), "seconds": round(time.time() - t0, 2)}
        except Exception as exc:  # noqa: BLE001
            return {"ok": False, "reason": classify_failure(exc)}

    def ask_ensemble(q):
        count(5)
        t0 = time.time()
        failures: list = []
        try:
            answer, candidates, metrics, _ = build_ensemble_answer(
                providers=providers, history=[], user_input=INSTRUCTION + q["q"], sources=[],
                bot_count=4, privacy_redaction=False, mode="fast", failures_out=failures,
            )
            return {
                "ok": True, "text": answer, "seconds": round(time.time() - t0, 2),
                "failures": failures,
                "candidates": [
                    {"provider": c.provider_name, "bot": c.bot_name, "total": round(c.total_score, 3), "text": c.text}
                    for c in candidates if not c.text.startswith("(bot failed")
                ],
            }
        except Exception as exc:  # noqa: BLE001
            return {"ok": False, "reason": classify_failure(exc)}

    jobs = []
    for q in factual:
        for p in providers:
            jobs.append(("single:" + p.name, q, p))
        jobs.append(("ensemble", q, None))

    raw: dict[str, dict[str, dict]] = {}
    started = time.time()

    def run(job):
        cond, q, p = job
        return cond, q["id"], (ask_ensemble(q) if cond == "ensemble" else ask_single(p, q))

    with ThreadPoolExecutor(max_workers=WORKERS) as pool:
        for i, (cond, qid, res) in enumerate(pool.map(run, jobs), 1):
            raw.setdefault(cond, {})[qid] = res
            if i % 25 == 0:
                print(f"  factual {i}/{len(jobs)} ({int(time.time() - started)}s, {calls['n']} calls)")

    accepted = {q["id"]: q["accepted"] for q in factual}
    cats = {q["id"]: q["cat"] for q in factual}

    def outcomes(cond: str, mode: str) -> dict[str, bool]:
        return {qid: sc.grade(r["text"], accepted[qid], mode) for qid, r in raw.get(cond, {}).items() if r.get("ok")}

    conditions: dict[str, dict[str, bool]] = {}
    for mode in ("strict", "lenient"):
        for cond in raw:
            conditions[f"{cond}|{mode}"] = outcomes(cond, mode)
        # Council candidates, graded on their own text
        top, anyc = {}, {}
        for qid, r in raw.get("ensemble", {}).items():
            if r.get("ok") and r.get("candidates"):
                best = max(r["candidates"], key=lambda c: c["total"])
                top[qid] = sc.grade(best["text"], accepted[qid], mode)
                anyc[qid] = any(sc.grade(c["text"], accepted[qid], mode) for c in r["candidates"])
        conditions[f"candidate_top|{mode}"] = top
        conditions[f"candidate_any|{mode}"] = anyc

    single_names = [c for c in raw if c.startswith("single:")]
    summary_factual = {}
    for key, oc in conditions.items():
        k, n = sum(oc.values()), len(oc)
        summary_factual[key] = {"correct": k, "n": n, "ci": sc.wilson(k, n)}

    comparisons = {}
    for mode in ("strict", "lenient"):
        ens = conditions[f"ensemble|{mode}"]
        for s in single_names:
            comparisons[f"ensemble_vs_{s}|{mode}"] = sc.paired(ens, conditions[f"{s}|{mode}"])
        # versus the best single provider (picked AFTER seeing results, so this is flattering to the single: say so)
        best_single = max(single_names, key=lambda s: sum(conditions[f"{s}|{mode}"].values()))
        comparisons[f"ensemble_vs_best_single|{mode}"] = {"best_single": best_single, **sc.paired(ens, conditions[f"{best_single}|{mode}"])}

    # Cases worth reading: the merge lost something a candidate or single model had.
    detail = []
    for q in factual:
        qid = q["id"]
        ens = raw.get("ensemble", {}).get(qid, {})
        row = {"id": qid, "cat": cats[qid], "question": q["q"], "accepted": q["accepted"],
               "ensemble": ens.get("text") if ens.get("ok") else None,
               "singles": {s.split(":", 1)[1]: (raw[s].get(qid, {}).get("text") if raw[s].get(qid, {}).get("ok") else None) for s in single_names}}
        row["ensemble_right_strict"] = conditions["ensemble|strict"].get(qid)
        row["any_single_right_strict"] = any(conditions[f"{s}|strict"].get(qid) for s in single_names)
        row["any_candidate_right_strict"] = conditions["candidate_any|strict"].get(qid)
        detail.append(row)

    by_cat = {}
    for cat in sorted(set(cats.values())):
        ids = [i for i in cats if cats[i] == cat]
        by_cat[cat] = {
            key: {"correct": sum(1 for i in ids if oc.get(i)), "n": sum(1 for i in ids if i in oc)}
            for key, oc in conditions.items() if key.endswith("|strict") and (key.startswith("ensemble") or key.startswith("single") or key.startswith("candidate_any"))
        }

    failures_factual = {c: sum(1 for r in v.values() if not r.get("ok")) for c, v in raw.items()}
    latency = {c: round(sum(r["seconds"] for r in v.values() if r.get("ok")) / max(1, sum(1 for r in v.values() if r.get("ok"))), 2) for c, v in raw.items()}

    # ---------------- Check mode ----------------
    gold_rows = {c["id"]: c for p in check for c in p["claims"]}
    verdicts: dict[str, dict[str, dict]] = {}  # verifier -> claim id -> judgment
    verifier_failures: dict[str, int] = {}
    verifier_models = providers[:3]

    def run_check_job(job):
        passage, provider = job
        count()
        claims = [{"text": c["text"], "cites": []} for c in passage["claims"]]
        sources = ce.clean_sources([{"label": passage["label"], "text": passage["text"]}])
        try:
            out = ce.run_verifier(provider, claims, sources, CALL_TIMEOUT)
            return provider.name, passage, out, None
        except Exception as exc:  # noqa: BLE001
            return provider.name, passage, {}, classify_failure(exc)

    with ThreadPoolExecutor(max_workers=WORKERS) as pool:
        for name, passage, out, err in pool.map(run_check_job, [(pa, pr) for pa in check for pr in verifier_models]):
            if err:
                verifier_failures[name] = verifier_failures.get(name, 0) + 1
            for i, claim in enumerate(passage["claims"], start=1):
                if i in out:
                    verdicts.setdefault(name, {})[claim["id"]] = out[i]

    def rows_for(names):
        """One row per claim that every named verifier judged, aggregated as the product does."""
        rows = []
        for cid, gold in gold_rows.items():
            if not all(cid in verdicts.get(n, {}) for n in names):
                continue
            claim = {"text": gold["text"], "cites": []}
            results = [(n, {1: verdicts[n][cid]}) for n in names]
            agg = ce.aggregate([claim], results, True, {"S1"})[0]
            rows.append({"id": cid, "gold": gold["gold"], "verdict": agg["verdict"], "support_share": agg["support_share"], "world_true": bool(gold.get("world_true"))})
        return rows

    names = [p.name for p in verifier_models if p.name in verdicts]
    check_out = {"verifiers": names, "failures": verifier_failures, "conditions": {}}
    for n in names:
        check_out["conditions"][f"single:{n}"] = sc.check_metrics(rows_for([n]))
    if len(names) >= 2:
        check_out["conditions"]["verifiers_2"] = sc.check_metrics(rows_for(names[:2]))
        check_out["calibration_2"] = sc.calibration_table(rows_for(names[:2]))
    if len(names) >= 3:
        check_out["conditions"]["verifiers_3"] = sc.check_metrics(rows_for(names[:3]))
        check_out["calibration_3"] = sc.calibration_table(rows_for(names[:3]))
    final_rows = rows_for(names[: min(3, len(names))]) if names else []
    check_out["wrong_calls"] = [r for r in final_rows if sc.map_prediction(r["verdict"]) != r["gold"]]

    result = {
        "generated": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "smoke": args.smoke,
        "prereg_commit": "0bd3425",
        "code_commit": git("rev-parse", "--short", "HEAD"),
        "providers": [{"name": p.name, "model": p.model} for p in providers],
        "providers_left_out": unavailable,
        "providers_configured": len(configured),
        "key_variables_found": sorted(key_names),
        "model_calls": calls["n"],
        "runs_per_condition": 1,
        "factual": {
            "summary": summary_factual, "comparisons": comparisons, "by_category": by_cat,
            "failures": failures_factual, "mean_seconds": latency, "detail": detail,
        },
        "check": check_out,
    }
    out_path = Path(args.out) if args.out else HERE / "results" / ("smoke.json" if args.smoke else f"results-{datetime.now(timezone.utc).strftime('%Y-%m-%d')}.json")
    out_path.parent.mkdir(exist_ok=True)
    out_path.write_text(json.dumps(result, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"wrote {out_path}  ({calls['n']} model calls, {int(time.time() - started)}s)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
