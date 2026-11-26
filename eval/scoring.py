"""Grading and statistics for the evaluation. Pure functions, no network.

These rules were written, and committed together with the datasets, BEFORE any
model was run, so the grading cannot be tuned to the results. If a rule changes
later, the change is a new commit and the results file records which commit
produced it.

Grading a short answer
----------------------
Both the answer and each accepted string are normalised the same way: lower-
cased, accents removed, thousands separators dropped (1,024 -> 1024), and
split into tokens that are either words or numbers (a minus sign is kept only
when it starts a number, so "-4" is not "4"). An answer matches when some
accepted string appears in it as a run of whole tokens.

  strict   the match must start within the first STRICT_TOKENS tokens. The
           model was told to answer with only the final answer, so a correct
           answer is expected up front. This is the primary measure.
  lenient  the match may be anywhere. A long answer that mentions the right
           string next to wrong ones still counts, which favours long answers,
           so it is reported as a second measure, never the headline.

Neither is a perfect judge. Both are reported so a reader can see how much the
choice matters.
"""

from __future__ import annotations

import math
import re
import unicodedata
from typing import Dict, Iterable, List, Sequence, Tuple

STRICT_TOKENS = 12

_TOKEN = re.compile(r"(?<![0-9a-z])-?\d+(?:\.\d+)?|[0-9]+|[a-z]+")


def tokens(text: str) -> List[str]:
    flat = unicodedata.normalize("NFKD", str(text)).encode("ascii", "ignore").decode("ascii").lower()
    flat = re.sub(r"(?<=\d),(?=\d{3}(?!\d))", "", flat)  # 1,024 -> 1024
    return _TOKEN.findall(flat)


def _find(haystack: Sequence[str], needle: Sequence[str]) -> int:
    """Index where `needle` starts in `haystack` as a run of whole tokens, or -1."""
    n = len(needle)
    if n == 0:
        return -1
    for i in range(len(haystack) - n + 1):
        if list(haystack[i : i + n]) == list(needle):
            return i
    return -1


def grade(answer: str, accepted: Iterable[str], mode: str = "strict") -> bool:
    if mode not in ("strict", "lenient"):
        raise ValueError("mode must be 'strict' or 'lenient'")
    answer_tokens = tokens(answer or "")
    for gold in accepted:
        at = _find(answer_tokens, tokens(gold))
        if at != -1 and (mode == "lenient" or at < STRICT_TOKENS):
            return True
    return False


# --------------------------------------------------------------------------
# Statistics
# --------------------------------------------------------------------------


def wilson(k: int, n: int, z: float = 1.96) -> Tuple[float, float]:
    """95% Wilson score interval for k successes in n trials."""
    if n == 0:
        return (0.0, 1.0)
    p = k / n
    denom = 1 + z * z / n
    centre = (p + z * z / (2 * n)) / denom
    half = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / denom
    return (max(0.0, centre - half), min(1.0, centre + half))


def mcnemar_exact(only_a: int, only_b: int) -> float:
    """Two-sided exact p-value for paired binary outcomes: `only_a` items where
    just A was right, `only_b` where just B was. 1.0 when they never differ."""
    n = only_a + only_b
    if n == 0:
        return 1.0
    k = min(only_a, only_b)
    tail = sum(math.comb(n, i) for i in range(k + 1)) / (2**n)
    return min(1.0, 2 * tail)


def paired(a: Dict[str, bool], b: Dict[str, bool]) -> Dict[str, float]:
    """Compare two conditions over the questions both have an outcome for."""
    ids = sorted(set(a) & set(b))
    only_a = sum(1 for i in ids if a[i] and not b[i])
    only_b = sum(1 for i in ids if b[i] and not a[i])
    both = sum(1 for i in ids if a[i] and b[i])
    neither = sum(1 for i in ids if not a[i] and not b[i])
    return {
        "n": len(ids),
        "both_right": both,
        "neither_right": neither,
        "only_a": only_a,
        "only_b": only_b,
        "p_value": mcnemar_exact(only_a, only_b),
    }


# --------------------------------------------------------------------------
# Check mode
# --------------------------------------------------------------------------

GOLD_LABELS = ("supported", "contradicted", "unsupported")


def map_prediction(verdict: str) -> str:
    """Collapse the tool's verdicts onto the three gold labels. "unverified"
    (a supported/contradicted verdict whose quote was not in the source) and
    "unclear" both mean the tool did NOT establish the claim, so they land with
    "unsupported"."""
    if verdict in ("supported", "contradicted"):
        return verdict
    return "unsupported"


def check_metrics(rows: Sequence[Dict[str, str]]) -> Dict[str, object]:
    """rows: [{"gold": ..., "verdict": ...}]. Returns counts and the rates that
    matter: how often a false claim was wrongly called supported (the dangerous
    error), and how often a true one was wrongly flagged."""
    confusion: Dict[str, Dict[str, int]] = {g: {p: 0 for p in GOLD_LABELS} for g in GOLD_LABELS}
    for row in rows:
        confusion[row["gold"]][map_prediction(row["verdict"])] += 1

    not_supported_gold = [r for r in rows if r["gold"] != "supported"]
    supported_gold = [r for r in rows if r["gold"] == "supported"]
    false_support = sum(1 for r in not_supported_gold if map_prediction(r["verdict"]) == "supported")
    missed_support = sum(1 for r in supported_gold if map_prediction(r["verdict"]) != "supported")
    exact = sum(confusion[g][g] for g in GOLD_LABELS)
    return {
        "n": len(rows),
        "exact_matches": exact,
        "exact_ci": wilson(exact, len(rows)),
        "confusion": confusion,
        "false_support": {"k": false_support, "n": len(not_supported_gold), "ci": wilson(false_support, len(not_supported_gold))},
        "missed_support": {"k": missed_support, "n": len(supported_gold), "ci": wilson(missed_support, len(supported_gold))},
    }


def calibration_table(rows: Sequence[Dict[str, object]]) -> List[Dict[str, object]]:
    """rows: [{"support_share": float|None, "gold": str}]. One line per distinct
    support_share: how many claims, and what fraction really were supported.
    Too few rows per line to call this calibration; it shows the shape only."""
    by_share: Dict[float, List[str]] = {}
    for row in rows:
        share = row.get("support_share")
        if isinstance(share, (int, float)):
            by_share.setdefault(round(float(share), 2), []).append(str(row["gold"]))
    return [
        {
            "support_share": share,
            "n": len(golds),
            "actually_supported": sum(1 for g in golds if g == "supported"),
            "fraction_supported": round(sum(1 for g in golds if g == "supported") / len(golds), 3),
        }
        for share, golds in sorted(by_share.items())
    ]
