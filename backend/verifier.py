from typing import Optional

try:
    from .schemas import AnalyzeResponse, HighlightSpan, UnclearItem
except ImportError:
    from schemas import AnalyzeResponse, HighlightSpan, UnclearItem


_QUOTE_TRANSLATION = str.maketrans(
    {
        "‘": "'",
        "’": "'",
        "‚": "'",
        "‛": "'",
        "“": '"',
        "”": '"',
        "„": '"',
        "‟": '"',
    }
)


def _normalize_quote(text: str) -> str:
    normalized = text.translate(_QUOTE_TRANSLATION).casefold()
    return " ".join(normalized.split())


def _normalize_source_with_offsets(text: str) -> tuple[str, list[tuple[int, int]]]:
    normalized: list[str] = []
    offsets: list[tuple[int, int]] = []
    index = 0

    while index < len(text):
        character = text[index]
        if character.isspace():
            end = index + 1
            while end < len(text) and text[end].isspace():
                end += 1
            if normalized and normalized[-1] == " ":
                offsets[-1] = (offsets[-1][0], end)
            else:
                normalized.append(" ")
                offsets.append((index, end))
            index = end
            continue

        folded = character.translate(_QUOTE_TRANSLATION).casefold()
        for normalized_character in folded:
            normalized.append(normalized_character)
            offsets.append((index, index + 1))
        index += 1

    return "".join(normalized), offsets


def find_span(raw_text: str, quote: str) -> Optional[HighlightSpan]:
    needle = _normalize_quote(quote)
    if not needle:
        return None

    normalized_text, offsets = _normalize_source_with_offsets(raw_text)
    position = normalized_text.find(needle)
    if position < 0:
        return None

    end_position = position + len(needle) - 1
    return HighlightSpan(
        start=offsets[position][0],
        end=offsets[end_position][1],
    )


def verify_quotes(
    response: AnalyzeResponse,
    original_text: str,
) -> AnalyzeResponse:
    verified = []
    downgraded = []
    for item in response.confirmed:
        span = find_span(original_text, item.source_quote)
        if span is not None:
            verified.append(item.model_copy(update={"highlight_span": span}))
            continue

        downgraded.append(
            UnclearItem(
                id=item.id,
                source_quote=item.source_quote,
                normalized_requirement=item.normalized_requirement,
                highlight_span=None,
                vague_term="Unverified quote",
                flagged_terms=[],
                issue_type="Unverifiable",
                undecided_decision="Quote did not exactly match original text",
                certainty_factor=-0.6,
                triggered_rules=[*item.triggered_rules, "QUOTE_LOCK_GATE"],
                reasoning_trace=(
                    "Blocked by Quote-Lock Gate: normalized substring not found "
                    "in original message"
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
