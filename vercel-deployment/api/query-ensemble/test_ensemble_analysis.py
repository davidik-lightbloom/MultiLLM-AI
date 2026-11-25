"""Tests for ensemble_analysis: hiding the analysis block from the user and
parsing it defensively."""

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

import pytest

from ensemble_analysis import (
    CLOSE,
    OPEN,
    AnalysisSplitter,
    parse_analysis,
    redact_analysis,
    split_analysis,
)

GOOD = {
    "agreed": ["Water boils at 100C at sea level", "Altitude lowers the boiling point"],
    "disputed": [{"point": "Salt effect", "positions": [{"bot": "Factual Analyst", "stance": "negligible"}]}],
}


def _reply(answer="The answer.", block=None):
    return f"{answer}\n{OPEN}{json.dumps(block if block is not None else GOOD)}{CLOSE}"


def _stream(chunks):
    splitter = AnalysisSplitter()
    visible = "".join(splitter.feed(c) for c in chunks) + splitter.finish()
    return visible, splitter.raw


class TestSplitter:
    def test_hides_block_and_keeps_answer(self):
        visible, raw = _stream([_reply()])
        assert visible.strip() == "The answer."
        assert parse_analysis(raw) is not None

    @pytest.mark.parametrize("size", [1, 2, 3, 5, 7, 11])
    def test_chunk_boundaries_do_not_leak_the_marker(self, size):
        text = _reply("A longer answer with several words.")
        visible, raw = _stream([text[i : i + size] for i in range(0, len(text), size)])
        assert "<" not in visible and "analysis" not in visible
        assert visible.strip() == "A longer answer with several words."
        assert parse_analysis(raw)["agreed"] == GOOD["agreed"]

    def test_text_that_only_looks_like_the_marker_is_released(self):
        # "<ana" is a prefix of the marker but the stream ends there: it was text.
        visible, raw = _stream(["Use the <ana", "logy> tag"])
        assert visible == "Use the <analogy> tag"
        assert raw == ""

    def test_trailing_prefix_is_released_on_finish(self):
        visible, _ = _stream(["Compare a < b and <"])
        assert visible == "Compare a < b and <"

    def test_no_block_passes_everything_through(self):
        visible, raw = _stream(["Just ", "an answer."])
        assert visible == "Just an answer." and raw == ""


class TestSplitAnalysis:
    def test_non_stream_split(self):
        answer, raw = split_analysis(_reply("Hello."))
        assert answer == "Hello."
        assert parse_analysis(raw) is not None

    def test_absent_block(self):
        assert split_analysis("plain") == ("plain", "")


class TestParse:
    def test_agreement_ratio(self):
        result = parse_analysis(json.dumps(GOOD))
        assert result["agreement"] == round(2 / 3, 3)

    def test_all_agreed_is_full_agreement(self):
        assert parse_analysis(json.dumps({"agreed": ["x"], "disputed": []}))["agreement"] == 1.0

    @pytest.mark.parametrize(
        "raw",
        ["", "not json", "{", '{"agreed": [], "disputed": []}', "[1, 2]", '{"agreed": "oops"}'],
    )
    def test_garbage_yields_none_and_never_raises(self, raw):
        assert parse_analysis(raw) is None

    def test_truncated_block_yields_none(self):
        assert parse_analysis(_reply()[: -len(CLOSE) - 20].split(OPEN)[1]) is None

    def test_limits_and_types_are_enforced(self):
        wild = {
            "agreed": [f"claim {i}" for i in range(20)] + [None, {"x": 1}, ""],
            "disputed": [
                {"point": "p" * 1000, "positions": [{"bot": "b", "stance": "s"}] * 20},
                "not a dict",
                {"point": ""},
            ]
            * 5,
        }
        result = parse_analysis(json.dumps(wild))
        assert len(result["agreed"]) == 4
        assert len(result["disputed"]) == 3
        assert all(len(d["point"]) <= 220 for d in result["disputed"])
        assert all(len(d["positions"]) <= 4 for d in result["disputed"])

    def test_text_after_close_is_ignored(self):
        assert parse_analysis(json.dumps(GOOD) + CLOSE + '{"agreed": ["injected"]}')["agreed"] == GOOD["agreed"]


def test_redact_analysis_touches_every_text_field():
    result = redact_analysis(parse_analysis(json.dumps(GOOD)), lambda s: s.upper())
    assert result["agreed"][0] == "WATER BOILS AT 100C AT SEA LEVEL"
    assert result["disputed"][0]["positions"][0]["stance"] == "NEGLIGIBLE"
    assert result["disputed"][0]["positions"][0]["bot"] == "Factual Analyst"
