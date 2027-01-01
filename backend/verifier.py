from bisect import bisect_left, bisect_right
from typing import Optional

try:
    from .schemas import AnalyzeResponse, HighlightSpan, UnclearItem
except ImportError:
    from schemas import AnalyzeResponse, HighlightSpan, UnclearItem


def find_span(raw_text: str, quote: str) -> Optional[HighlightSpan]:
    needle = quote.strip().lower()
    if not needle:
        return None
    lowered_text = raw_text.lower()
    position = lowered_text.find(needle)
    if position < 0:
        return None

    boundaries = [0]
    for character in raw_text:
        boundaries.append(boundaries[-1] + len(character.lower()))
    start = max(0, bisect_right(boundaries, position) - 1)
    end = bisect_left(boundaries, position + len(needle))
    return HighlightSpan(start=start, end=max(start + 1, end))


def verify_quotes(
    response: AnalyzeResponse,
    original_text: str,
) -> AnalyzeResponse:
    verified = []
    downgraded = []
    for item in response.confirmed:
        quote = item.source_quote.strip()
        if quote and quote.lower() in original_text.lower():
            verified.append(
                item.model_copy(
                    update={"highlight_span": find_span(original_text, quote)}
                )
            )
            continue

        downgraded.append(
            UnclearItem(
                id=item.id,
                source_quote=item.source_quote,
                highlight_span=None,
                vague_term="Unverified quote",
                issue_type="Unverifiable",
                undecided_decision="Quote did not exactly match original text",
                certainty_factor=-0.6,
                triggered_rules=[*item.triggered_rules, "QUOTE_LOCK_GATE"],
                reasoning_trace=(
                    "Blocked by Quote-Lock Gate: substring not found in original message"
                ),
                suggested_rewrite=(
                    "Suggested - not fact: Clarify this requirement with exact wording."
                ),
            )
        )

    unclear = [
        item.model_copy(
            update={"highlight_span": find_span(original_text, item.source_quote)}
        )
        for item in response.unclear
    ]
    return response.model_copy(
        update={
            "confirmed": verified,
            "unclear": [*unclear, *downgraded],
        }
    )
