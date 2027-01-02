import re

try:
    from .schemas import AnalyzeResponse, ConfirmedItem, SDLCSuggestion, UnclearItem
except ImportError:
    from schemas import AnalyzeResponse, ConfirmedItem, SDLCSuggestion, UnclearItem


VAGUE_TERM_RULES = [
    {"rule_id": "VAGUE_MODERN", "pattern_regex": r"\bmodern\b", "issue_type": "Ambiguous", "md_penalty": 0.35, "explanation": "Define the specific capabilities meant by modern."},
    {"rule_id": "VAGUE_SIMPLE", "pattern_regex": r"\bsimple\b", "issue_type": "Ambiguous", "md_penalty": 0.3, "explanation": "Specify the actions or limits meant by simple."},
    {"rule_id": "VAGUE_FAST", "pattern_regex": r"\bfast\b", "issue_type": "Unverifiable", "md_penalty": 0.4, "explanation": "Replace fast with a measurable response-time target."},
    {"rule_id": "VAGUE_ASAP", "pattern_regex": r"\basap\b", "issue_type": "Ambiguous", "md_penalty": 0.45, "explanation": "Replace ASAP with a calendar date or agreed duration."},
    {"rule_id": "VAGUE_USER_FRIENDLY", "pattern_regex": r"\buser[\s-]+friendly\b", "issue_type": "Ambiguous", "md_penalty": 0.4, "explanation": "Describe observable usability outcomes or acceptance criteria."},
    {"rule_id": "VAGUE_SCALABLE", "pattern_regex": r"\bscalable\b", "issue_type": "Unverifiable", "md_penalty": 0.4, "explanation": "State the expected users, workload, and growth threshold."},
    {"rule_id": "VAGUE_SOON", "pattern_regex": r"\bsoon\b", "issue_type": "Ambiguous", "md_penalty": 0.4, "explanation": "Replace soon with a specific date or interval."},
    {"rule_id": "VAGUE_NICE", "pattern_regex": r"\bnice\b", "issue_type": "Ambiguous", "md_penalty": 0.3, "explanation": "Name the concrete quality or behavior expected."},
    {"rule_id": "VAGUE_CHEAP", "pattern_regex": r"\bcheap\b", "issue_type": "Unverifiable", "md_penalty": 0.4, "explanation": "Specify a budget ceiling or cost range."},
    {"rule_id": "VAGUE_BEST", "pattern_regex": r"\bbest\b", "issue_type": "Ambiguous", "md_penalty": 0.35, "explanation": "Define the criteria used to compare alternatives."},
    {"rule_id": "VAGUE_CLEAN", "pattern_regex": r"\bclean\b", "issue_type": "Ambiguous", "md_penalty": 0.3, "explanation": "State the measurable quality or presentation criteria."},
    {"rule_id": "VAGUE_EASY", "pattern_regex": r"\beasy\b", "issue_type": "Ambiguous", "md_penalty": 0.35, "explanation": "Describe the user task and its acceptable effort or steps."},
    {"rule_id": "VAGUE_FLEXIBLE", "pattern_regex": r"\bflexible\b", "issue_type": "Ambiguous", "md_penalty": 0.35, "explanation": "Identify which settings, inputs, or behaviors can vary."},
    {"rule_id": "VAGUE_ROBUST", "pattern_regex": r"\brobust\b", "issue_type": "Unverifiable", "md_penalty": 0.4, "explanation": "Define the failure conditions and recovery expectations."},
    {"rule_id": "VAGUE_SEAMLESS", "pattern_regex": r"\bseamless\b", "issue_type": "Ambiguous", "md_penalty": 0.35, "explanation": "Specify the integration flow and observable success conditions."},
    {"rule_id": "VAGUE_NEXT_WEEK", "pattern_regex": r"\bnext\s+week\b", "issue_type": "Ambiguous", "md_penalty": 0.4, "explanation": "Replace the relative date with a specific calendar date."},
    {"rule_id": "VAGUE_ABOUT", "pattern_regex": r"\babout(?=\s+(?:(?:[$₹])\s*)?\d)", "issue_type": "Unverifiable", "md_penalty": 0.35, "explanation": "Confirm the exact amount or an agreed budget range."},
    {"rule_id": "VAGUE_AROUND", "pattern_regex": r"\baround(?=\s+(?:\w+\s+)?(?:\d|January|February|March|April|May|June|July|August|September|October|November|December))", "issue_type": "Ambiguous", "md_penalty": 0.3, "explanation": "Confirm the exact date or an agreed date range."},
    {"rule_id": "UNCERTAINTY_NEED_TO_CONFIRM", "pattern_regex": r"\bneed(?:s)?\s+to\s+confirm\b", "issue_type": "Missing", "md_penalty": 0.45, "explanation": "Record the decision as open until the responsible person confirms it."},
    {"rule_id": "UNCERTAINTY_NOT_PICKED", "pattern_regex": r"\b(?:have|has|had)\s+not\s+picked(?:\s+\w+){0,5}\s+yet\b", "issue_type": "Missing", "md_penalty": 0.45, "explanation": "Identify who will choose the option and when the choice is due."},
    {"rule_id": "UNCERTAINTY_HAVENT_PICKED", "pattern_regex": r"\b(?:haven['’]t|hasn['’]t|hadn['’]t)\s+picked(?:\s+\w+){0,5}\s+yet\b", "issue_type": "Missing", "md_penalty": 0.45, "explanation": "Identify who will choose the option and when the choice is due."},
]

_CONCRETE_FEATURE_ACTION = re.compile(
    r"\b(?:browse|see|view|display|show|send|submit|request|book|search|filter|"
    r"sign\s+in|log\s+in|login|pay|order|upload|download|create|add|manage|"
    r"select|choose|track|register|allow|enable|support)\b",
    re.IGNORECASE,
)
_QUESTION_START = re.compile(
    r"^\s*[\"'“”‘’([{]*\s*(?:who|what|when|where|why|how|which|can|could|"
    r"would|will|shall|may|should|do|does|did|is|are|have|has|had)\b",
    re.IGNORECASE,
)


def _matching_rules(text: str) -> list[tuple[dict, str]]:
    matches = []
    for rule in VAGUE_TERM_RULES:
        match = re.search(rule["pattern_regex"], text, re.IGNORECASE)
        if match:
            matches.append((rule, match.group(0)))
    return matches


def _is_question(text: str) -> bool:
    return bool(re.search(r"\?(?:[\"'”’)]*)$", text.strip())) or bool(
        _QUESTION_START.search(text)
    )


def is_concrete_feature(text: str) -> bool:
    return bool(_CONCRETE_FEATURE_ACTION.search(text))


def concrete_feature_actions(text: str) -> list[str]:
    return list(
        dict.fromkeys(
            match.group(0).casefold()
            for match in _CONCRETE_FEATURE_ACTION.finditer(text)
        )
    )


def _certainty(base_mb: float, matches: list[tuple[dict, str]]) -> float:
    md = 0.0
    for rule, _ in matches:
        penalty = rule["md_penalty"]
        md = md + penalty * (1.0 - md)
    return round(max(-1.0, min(1.0, base_mb - md)), 2)


def _reasoning(matches: list[tuple[dict, str]], certainty_factor: float) -> str:
    if matches:
        fired = "; ".join(
            f'{rule["rule_id"]}: {rule["explanation"]}' for rule, _ in matches
        )
    else:
        fired = "No vague-term rules fired"
    return f"{fired}. Final certainty factor: {certainty_factor:.2f}."


def compute_sdlc_suggestion(
    confirmed_count: int,
    unclear_count: int,
    missing_count: int,
) -> SDLCSuggestion:
    confirmed = max(0, confirmed_count)
    unclear = max(0, unclear_count)
    missing = max(0, missing_count)
    total = confirmed + unclear + missing
    if total == 0:
        return SDLCSuggestion(
            model="Agile",
            reason="No requirements were available; use short iterations while discovery continues.",
        )

    clarity = confirmed / total
    uncertainty = (unclear + missing) / total
    if clarity >= 0.9:
        model = "Waterfall"
        reason = f"High clarity ({clarity:.0%}) supports defining a stable plan and sequence."
    elif clarity >= 0.75:
        model = "Incremental"
        reason = f"High clarity ({clarity:.0%}) supports staged delivery with bounded scope."
    elif uncertainty >= 0.5:
        model = "Prototyping"
        reason = f"Unclear and missing decisions make early prototypes useful ({uncertainty:.0%} of items)."
    else:
        model = "Agile"
        reason = f"Iterative review can resolve remaining uncertainty ({uncertainty:.0%} of items)."
    return SDLCSuggestion(model=model, reason=reason)


def apply_expert_rules(response: AnalyzeResponse) -> AnalyzeResponse:
    confirmed_items = []
    downgraded_items = []
    unclear_items = []

    for item in response.confirmed:
        matches = _matching_rules(item.source_quote)
        certainty = _certainty(0.8, matches)
        rule_ids = [rule["rule_id"] for rule, _ in matches]
        trace = _reasoning(matches, certainty)
        if matches:
            term = matches[0][1]
            downgraded_items.append(
                UnclearItem(
                    id=item.id,
                    source_quote=item.source_quote,
                    normalized_requirement=item.normalized_requirement,
                    highlight_span=item.highlight_span,
                    vague_term=term,
                    flagged_terms=list(dict.fromkeys(match for _, match in matches)),
                    issue_type=matches[0][0]["issue_type"],
                    undecided_decision=f"Clarify the meaning of {term!r} before confirming this requirement.",
                    certainty_factor=certainty,
                    triggered_rules=rule_ids,
                    reasoning_trace=trace,
                    suggested_rewrite=f"Suggested - not fact: Replace {term!r} with a measurable criterion and acceptance threshold.",
                )
            )
        else:
            confirmed_items.append(
                item.model_copy(
                    update={
                        "certainty_factor": certainty,
                        "triggered_rules": rule_ids,
                        "reasoning_trace": trace,
                    }
                )
            )

    for item in response.unclear:
        matches = _matching_rules(item.source_quote)
        is_unconfirmed_question = (
            "QUESTION_NOT_CONFIRMED" in item.triggered_rules
            or _is_question(item.source_quote)
        )
        if (
            not matches
            and not is_unconfirmed_question
            and item.highlight_span is not None
            and is_concrete_feature(item.source_quote)
        ):
            confirmed_items.append(
                ConfirmedItem(
                    id=item.id,
                    category="Feature",
                    source_quote=item.source_quote,
                    statement=item.source_quote,
                    normalized_requirement=item.normalized_requirement,
                    highlight_span=item.highlight_span,
                    req_type="FR",
                    nfr_subtype=None,
                    view_mode=response.view_mode,
                    certainty_factor=0.8,
                    triggered_rules=[],
                    reasoning_trace=(
                        "Concrete feature wording passed quote-lock and did not "
                        "match the local vague-term or uncertainty rules."
                    ),
                    retrieved_rules=[],
                )
            )
            continue

        certainty = (
            item.certainty_factor
            if is_unconfirmed_question
            else _certainty(0.2, matches)
        )
        rule_ids = [rule["rule_id"] for rule, _ in matches]
        if is_unconfirmed_question:
            rule_ids.insert(0, "QUESTION_NOT_CONFIRMED")
        unclear_items.append(
            item.model_copy(
                update={
                    "vague_term": matches[0][1] if matches else item.vague_term,
                    "flagged_terms": list(dict.fromkeys(match for _, match in matches)),
                    "issue_type": matches[0][0]["issue_type"] if matches else item.issue_type,
                    "certainty_factor": certainty,
                    "triggered_rules": rule_ids,
                    "reasoning_trace": (
                        item.reasoning_trace
                        if is_unconfirmed_question
                        else _reasoning(matches, certainty)
                    ),
                }
            )
        )

    unclear_items.extend(downgraded_items)
    helpers = response.expert_helpers.model_copy(
        update={
            "sdlc_suggestion": compute_sdlc_suggestion(
                len(confirmed_items), len(unclear_items), len(response.missing)
            )
        }
    )
    return response.model_copy(
        update={
            "confirmed": confirmed_items,
            "unclear": unclear_items,
            "expert_helpers": helpers,
        }
    )
