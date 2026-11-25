"""synthesize_answer with the agreement analysis, plus the citation-scoring fix."""

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

import ai_client
from ai_client import Candidate, GenerationConfig, SourceChunk, source_support_score, synthesize_answer
from ensemble_analysis import CLOSE, OPEN

BLOCK = {
    "agreed": ["Both say it is safe"],
    "disputed": [
        {
            "point": "Dosage",
            "positions": [
                {"bot": "Factual Analyst", "stance": "low"},
                {"bot": "Made Up Bot", "stance": "high"},  # not a candidate the judge saw
            ],
        }
    ],
}


class FakeProvider:
    def __init__(self, reply, name="Fake", chunk=4):
        self.name, self.model, self._reply, self._chunk = name, "m", reply, chunk
        self.prompts = []

    def size(self):
        return 1

    def chat(self, messages, temperature, gen_p=None):
        self.prompts.append(messages[-1]["content"])
        return self._reply

    def chat_stream(self, messages, temperature, gen_p=None):
        self.prompts.append(messages[-1]["content"])
        for i in range(0, len(self._reply), self._chunk):
            yield self._reply[i : i + self._chunk]


def _candidates(n):
    texts = ["Alpha beta gamma delta epsilon.", "Zulu yankee xray whiskey victor.", "Tango sierra romeo quebec papa."]
    names = ["Factual Analyst", "Skeptical Reviewer", "Neutral Teacher"]
    return [Candidate(names[i], "Fake", 0, texts[i], 0.5, 0.5, 0.5, 0.9 - i / 10) for i in range(n)]


def _run(provider, candidates, *, stream, sources=()):
    events = list(
        synthesize_answer(candidates, [provider], "q?", False, GenerationConfig(), list(sources), stream=stream)
    )
    return events[:-1], events[-1]


REPLY = f"The merged answer.\n{OPEN}{json.dumps(BLOCK)}{CLOSE}"


def test_stream_hides_block_and_returns_analysis():
    tokens, done = _run(FakeProvider(REPLY), _candidates(2), stream=True)
    shown = "".join(e["text"] for e in tokens if e["event"] == "token")
    assert "analysis" not in shown and "{" not in shown
    assert done["answer"] == "The merged answer."
    assert done["analysis"]["agreed"] == ["Both say it is safe"]


def test_non_stream_hides_block_and_returns_analysis():
    _, done = _run(FakeProvider(REPLY), _candidates(2), stream=False)
    assert done["answer"] == "The merged answer."
    assert done["analysis"]["agreement"] == 0.5


def test_unseen_bot_cannot_be_attributed_a_position():
    _, done = _run(FakeProvider(REPLY), _candidates(2), stream=False)
    bots = [p["bot"] for p in done["analysis"]["disputed"][0]["positions"]]
    assert bots == ["Factual Analyst"]


def test_single_candidate_is_not_asked_for_an_analysis():
    provider = FakeProvider("Just one answer.")
    _, done = _run(provider, _candidates(1), stream=False)
    assert OPEN not in provider.prompts[0]
    assert done["analysis"] is None


def test_local_model_judge_is_not_asked_for_an_analysis():
    provider = FakeProvider("ok", name=ai_client.LOCAL_PROVIDER_NAME)
    _run(provider, _candidates(2), stream=False)
    assert OPEN not in provider.prompts[0]


def test_malformed_block_leaves_the_answer_intact():
    _, done = _run(FakeProvider(f"Good answer.\n{OPEN}{{not json"), _candidates(2), stream=True)
    assert done["answer"] == "Good answer."
    assert done["analysis"] is None


def test_block_only_reply_falls_back_to_best_candidate():
    only_block = f"{OPEN}{json.dumps(BLOCK)}{CLOSE}"
    tokens, done = _run(FakeProvider(only_block), _candidates(2), stream=True)
    assert done["answer"] == _candidates(2)[0].text
    assert any(e["event"] == "token" and e["text"] == done["answer"] for e in tokens)


def test_no_sources_does_not_tell_the_judge_to_hedge_everything():
    with_none, with_some = FakeProvider("a"), FakeProvider("a")
    chunk = SourceChunk("S1", Path("doc.md"), "text", {"text"})
    _run(with_none, _candidates(2), stream=False)
    _run(with_some, _candidates(2), stream=False, sources=[chunk])
    assert "Keep only claims with source support" not in with_none.prompts[0]
    assert "Keep only claims with source support" in with_some.prompts[0]


def test_bare_citation_no_longer_counts_as_support():
    source = SourceChunk("S1", Path("doc.md"), "photosynthesis converts sunlight", {"photosynthesis", "converts", "sunlight"})
    padded = "Quantum chromodynamics describes gluon interactions inside protons. [S1]"
    nonexistent = "Quantum chromodynamics describes gluon interactions inside protons. [S9]"
    grounded = "Photosynthesis converts sunlight into chemical energy for plants. [S1]"
    assert source_support_score(padded, [source]) == 0.0
    assert source_support_score(nonexistent, [source]) == 0.0
    assert source_support_score(grounded, [source]) == 1.0
