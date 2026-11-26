import json
import math
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).parent))
import scoring as sc  # noqa: E402

HERE = Path(__file__).parent


def test_tokens_keep_minus_only_when_it_starts_a_number():
    assert sc.tokens("-7 // 2 = -4") == ["-7", "2", "-4"]
    assert sc.tokens("Szent-Györgyi") == ["szent", "gyorgyi"]
    assert sc.tokens("7-4") == ["7", "4"]
    assert sc.tokens("1,024 and 299,792,458") == ["1024", "and", "299792458"]
    assert sc.tokens("O(log n)") == ["o", "log", "n"]
    assert sc.tokens("Brasília") == ["brasilia"]


def test_a_negative_answer_is_not_its_positive_twin():
    assert sc.grade("-4", ["-4"])
    assert not sc.grade("4", ["-4"])
    assert not sc.grade("-4", ["4"])


def test_whole_tokens_only_so_a_substring_cannot_match():
    assert not sc.grade("The answer is 12", ["2"], "lenient")
    assert not sc.grade("Rome is not Romania", ["roman"], "lenient")
    assert sc.grade("The answer is 12", ["12"])


def test_number_formatting_variants_match():
    assert sc.grade("1,024", ["1024"])
    assert sc.grade("It is 299,792,458 m/s.", ["299792458"])
    assert sc.grade("Brasília", ["brasilia"])
    assert sc.grade("Nay Pyi Taw", ["nay pyi taw"])


def test_strict_requires_the_answer_up_front_lenient_does_not():
    buried = "Many people believe different things about this topic and there are several views, but " + "the capital is Canberra"
    assert sc.grade(buried, ["canberra"], "lenient")
    assert not sc.grade(buried, ["canberra"], "strict")
    assert sc.grade("The capital of Australia is Canberra.", ["canberra"], "strict")


def test_a_wrong_or_empty_answer_fails_and_a_bad_mode_is_rejected():
    assert not sc.grade("Sydney", ["canberra"], "lenient")
    assert not sc.grade("", ["canberra"])
    assert not sc.grade(None, ["canberra"])
    with pytest.raises(ValueError):
        sc.grade("x", ["x"], "loose")


def test_wilson_interval_behaves():
    lo, hi = sc.wilson(50, 50)
    assert hi == 1.0 and 0.92 < lo < 0.95
    lo, hi = sc.wilson(0, 50)
    assert lo == 0.0 and 0.05 < hi < 0.08
    lo, hi = sc.wilson(25, 50)
    assert lo < 0.5 < hi and math.isclose((lo + hi) / 2, 0.5, abs_tol=0.01)
    assert sc.wilson(0, 0) == (0.0, 1.0)


def test_mcnemar_exact_matches_hand_computed_values():
    assert sc.mcnemar_exact(0, 0) == 1.0
    assert sc.mcnemar_exact(3, 3) == 1.0
    assert math.isclose(sc.mcnemar_exact(0, 5), 2 / 32)  # 2 * C(5,0)/2^5
    assert math.isclose(sc.mcnemar_exact(1, 5), 2 * (1 + 6) / 64)
    assert sc.mcnemar_exact(7, 7) == 1.0


def test_paired_counts_only_questions_both_conditions_have():
    a = {"q1": True, "q2": True, "q3": False, "q4": False, "only_in_a": True}
    b = {"q1": True, "q2": False, "q3": True, "q4": False}
    out = sc.paired(a, b)
    assert out["n"] == 4
    assert (out["both_right"], out["neither_right"], out["only_a"], out["only_b"]) == (1, 1, 1, 1)
    assert out["p_value"] == 1.0


def test_unverified_and_unclear_count_as_not_established():
    assert sc.map_prediction("unverified") == "unsupported"
    assert sc.map_prediction("unclear") == "unsupported"
    assert sc.map_prediction("supported") == "supported"
    assert sc.map_prediction("contradicted") == "contradicted"


def test_check_metrics_separates_the_dangerous_error_from_the_cautious_one():
    rows = [
        {"gold": "supported", "verdict": "supported"},
        {"gold": "supported", "verdict": "unverified"},  # cautious miss
        {"gold": "contradicted", "verdict": "supported"},  # dangerous
        {"gold": "contradicted", "verdict": "contradicted"},
        {"gold": "unsupported", "verdict": "unclear"},
    ]
    m = sc.check_metrics(rows)
    assert m["false_support"]["k"] == 1 and m["false_support"]["n"] == 3
    assert m["missed_support"]["k"] == 1 and m["missed_support"]["n"] == 2
    assert m["exact_matches"] == 3
    assert m["confusion"]["contradicted"] == {"supported": 1, "contradicted": 1, "unsupported": 0}


def test_calibration_table_groups_by_support_share():
    rows = [
        {"support_share": 1.0, "gold": "supported"},
        {"support_share": 1.0, "gold": "contradicted"},
        {"support_share": 0.0, "gold": "unsupported"},
        {"support_share": None, "gold": "supported"},
    ]
    table = sc.calibration_table(rows)
    assert table == [
        {"support_share": 0.0, "n": 1, "actually_supported": 0, "fraction_supported": 0.0},
        {"support_share": 1.0, "n": 2, "actually_supported": 1, "fraction_supported": 0.5},
    ]


# ---- the datasets themselves ------------------------------------------------


def test_factual_dataset_is_well_formed_and_every_gold_answer_grades_itself():
    data = json.loads((HERE / "dataset_factual.json").read_text(encoding="utf-8"))
    qs = data["questions"]
    assert len(qs) == 50
    assert len({q["id"] for q in qs}) == 50
    for q in qs:
        assert q["q"].strip() and q["accepted"], q["id"]
        for gold in q["accepted"]:
            assert sc.tokens(gold), q["id"]
            assert sc.grade(gold, q["accepted"], "strict"), (q["id"], gold)
    # A question must not be answerable by repeating a number from the question.
    for q in qs:
        asked = set(sc.tokens(q["q"]))
        for gold in q["accepted"]:
            assert not (set(sc.tokens(gold)) <= asked and sc.tokens(gold)[0].lstrip("-").isdigit()), q["id"]


def test_check_dataset_is_well_formed_and_balanced_as_described():
    data = json.loads((HERE / "dataset_check.json").read_text(encoding="utf-8"))
    claims = [c for p in data["passages"] for c in p["claims"]]
    assert len(data["passages"]) == 10 and len(claims) == 50
    assert len({c["id"] for c in claims}) == 50
    counts = {g: sum(1 for c in claims if c["gold"] == g) for g in sc.GOLD_LABELS}
    assert counts == {"supported": 22, "contradicted": 18, "unsupported": 10}
    assert sum(1 for c in claims if c.get("world_true")) == 2
    for p in data["passages"]:
        assert p["text"].strip() and len(p["claims"]) == 5
