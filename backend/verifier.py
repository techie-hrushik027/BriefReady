try:
    from .schemas import AnalyzeResponse, UnclearItem
except ImportError:
    from schemas import AnalyzeResponse, UnclearItem


def verify_quotes(
    response: AnalyzeResponse,
    original_text: str,
) -> AnalyzeResponse:
    text_norm = " ".join(original_text.split()).lower()
    verified_confirmed = []
    downgraded_items = []

    for item in response.confirmed:
        quote_norm = " ".join(item.exact_quote.split()).lower()
        if quote_norm and quote_norm in text_norm:
            verified_confirmed.append(item)
            continue

        downgraded_items.append(
            UnclearItem(
                req_id=item.req_id,
                exact_quote=item.exact_quote,
                vague_term="Unverified Quote",
                cannot_decide=(
                    "Quote could not be verified verbatim in the original message."
                ),
                suggested_rewrite=item.statement,
                rewrite_note="Suggested - not fact",
            )
        )

    return AnalyzeResponse(
        detected_view=response.detected_view,
        confirmed=verified_confirmed,
        unclear=[*response.unclear, *downgraded_items],
        missing=response.missing,
        helpers=response.helpers,
        downgraded_count=response.downgraded_count + len(downgraded_items),
    )