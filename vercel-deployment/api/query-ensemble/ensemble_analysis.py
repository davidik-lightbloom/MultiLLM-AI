"""Where the models agreed and where they split, as reported by the merge step.

The synthesis call is asked to follow its answer with a short JSON block inside
<analysis>...</analysis>. This module keeps that block out of the text the user
sees (including mid-stream, where a marker can arrive split across chunks) and
turns it into a small, validated dict.

Everything here treats the block as untrusted model output. It is size-limited,
type-checked, and never raises: a missing, truncated or malformed block just
means "no analysis", and the answer is unaffected.
"""

from __future__ import annotations

import json
from typing import Any, Callable, Dict, List, Optional, Tuple

OPEN = "<analysis>"
CLOSE = "</analysis>"

MAX_AGREED = 4
MAX_DISPUTED = 3
MAX_POSITIONS = 4
MAX_TEXT = 220

# Appended to the synthesis prompt. `bot_names` are the candidates the model was
# shown, so a position can only be attributed to someone who actually spoke.
ANALYSIS_INSTRUCTIONS = (
    "\nAfter the answer, on a new line, output exactly one block in this form and nothing after it:\n"
    f"{OPEN}"
    '{"agreed": ["short claim every candidate made", ...], '
    '"disputed": [{"point": "what they split on", "positions": [{"bot": "<candidate name>", "stance": "..."}]}]}'
    f"{CLOSE}\n"
    f"Rules for the block: at most {MAX_AGREED} agreed items and {MAX_DISPUTED} disputed items, each under "
    "20 words. Use only the candidate names given above. If the candidates do not actually conflict, "
    'use "disputed": []. Never invent a disagreement to fill the block.\n'
)


class AnalysisSplitter:
    """Streaming filter: feed() returns only the text that is safe to show.

    The opening marker can be cut across chunks ("<ana" then "lysis>"), so a
    tail that could still turn into the marker is held back until the next
    chunk settles it. Everything after the marker is collected, not shown.
    """

    def __init__(self) -> None:
        self._held = ""
        self._in_block = False
        self._block: List[str] = []

    def feed(self, chunk: str) -> str:
        if self._in_block:
            self._block.append(chunk)
            return ""

        text = self._held + chunk
        self._held = ""
        at = text.find(OPEN)
        if at != -1:
            self._in_block = True
            self._block.append(text[at + len(OPEN) :])
            return text[:at]

        # Hold back the longest tail that is a prefix of the marker.
        for size in range(min(len(OPEN) - 1, len(text)), 0, -1):
            if OPEN.startswith(text[-size:]):
                self._held = text[-size:]
                return text[:-size]
        return text

    def finish(self) -> str:
        """Release anything held back (the stream ended mid-prefix, so it was
        ordinary text after all)."""
        held, self._held = self._held, ""
        return held

    @property
    def raw(self) -> str:
        return "".join(self._block)


def split_analysis(text: str) -> Tuple[str, str]:
    """(visible answer, raw analysis block) for a non-streamed reply."""
    at = text.find(OPEN)
    if at == -1:
        return text, ""
    return text[:at].rstrip(), text[at + len(OPEN) :]


# Upper bound on how many raw items are inspected, so a hostile block can't make
# this loop long. Well above the kept limits so junk entries don't crowd out
# valid ones.
_SCAN = 20


def _items(value: Any) -> List[Any]:
    """`value` if it is a list (bounded), else an empty list. A bare string
    must not be iterated character by character."""
    return value[:_SCAN] if isinstance(value, list) else []


def _clean(value: Any) -> str:
    return " ".join(str(value).split())[:MAX_TEXT] if isinstance(value, (str, int, float)) else ""


def parse_analysis(raw: str) -> Optional[Dict[str, Any]]:
    """Validated {"agreed", "disputed", "agreement"} or None.

    `agreement` is agreed / (agreed + disputed): the share of the points the
    merge step reported on that the candidates agreed about. It is None when
    nothing was reported.
    """
    if not raw:
        return None
    body = raw.split(CLOSE, 1)[0]
    start, end = body.find("{"), body.rfind("}")
    if start == -1 or end <= start:
        return None
    try:
        data = json.loads(body[start : end + 1])
    except (ValueError, TypeError):
        return None
    if not isinstance(data, dict):
        return None

    agreed = [c for c in (_clean(x) for x in _items(data.get("agreed"))) if c][:MAX_AGREED]

    disputed: List[Dict[str, Any]] = []
    for item in _items(data.get("disputed")):
        if not isinstance(item, dict):
            continue
        point = _clean(item.get("point"))
        if not point:
            continue
        positions = []
        for pos in _items(item.get("positions")):
            if not isinstance(pos, dict):
                continue
            bot, stance = _clean(pos.get("bot")), _clean(pos.get("stance"))
            if bot and stance:
                positions.append({"bot": bot, "stance": stance})
                if len(positions) == MAX_POSITIONS:
                    break
        disputed.append({"point": point, "positions": positions})
        if len(disputed) == MAX_DISPUTED:
            break

    total = len(agreed) + len(disputed)
    if total == 0:
        return None
    return {"agreed": agreed, "disputed": disputed, "agreement": round(len(agreed) / total, 3)}


def redact_analysis(analysis: Dict[str, Any], redact: Callable[[str], str]) -> Dict[str, Any]:
    """Run every free-text field through the caller's redactor."""
    return {
        "agreed": [redact(a) for a in analysis["agreed"]],
        "disputed": [
            {
                "point": redact(d["point"]),
                "positions": [{"bot": p["bot"], "stance": redact(p["stance"])} for p in d["positions"]],
            }
            for d in analysis["disputed"]
        ],
        "agreement": analysis["agreement"],
    }
