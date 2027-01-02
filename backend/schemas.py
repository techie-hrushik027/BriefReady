from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field


class StrictModel(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)


class HighlightSpan(StrictModel):
    start: int
    end: int


class ConfirmedItem(StrictModel):
    id: str
    category: Literal["Deliverable", "Feature", "Constraint", "Date", "Responsibility"]
    source_quote: str
    statement: str
    normalized_requirement: str
    highlight_span: Optional[HighlightSpan] = None
    req_type: Literal["FR", "NFR"]
    nfr_subtype: Optional[str] = None
    view_mode: Literal["User View", "System View"]
    certainty_factor: float
    triggered_rules: list[str]
    reasoning_trace: str
    retrieved_rules: list[str]


class UnclearItem(StrictModel):
    id: str
    source_quote: str
    normalized_requirement: str
    highlight_span: Optional[HighlightSpan] = None
    vague_term: str
    flagged_terms: list[str] = Field(default_factory=list)
    issue_type: Literal["Ambiguous", "Missing", "Incomplete", "Conflicting", "Unverifiable"]
    undecided_decision: str
    certainty_factor: float
    triggered_rules: list[str]
    reasoning_trace: str
    suggested_rewrite: str = Field(pattern=r"^Suggested - not fact: ")


class MissingItem(StrictModel):
    id: str
    category: str
    undecided_decision: str
    status: str = "[To be confirmed]"
    priority: Literal["P0", "P1", "P2"]
    question_group: Literal["Budget", "Timeline", "Compliance", "Hosting", "Ownership"]
    client_question: str


class DeliverableCheck(StrictModel):
    id: str
    text: str
    checked: bool = True


class DraftBrief(StrictModel):
    summary: str
    confirmed_deliverables: list[DeliverableCheck]
    tbc_fields: list[str]


class SDLCSuggestion(StrictModel):
    model: Literal["Agile", "Incremental", "Prototyping", "Waterfall"]
    reason: str


class MakeVsBuyItem(StrictModel):
    req_id: str
    item: str
    recommendation: Literal["Make", "Buy"]
    reason: str


class RoughFP(StrictModel):
    complexity: Literal["Simple", "Medium", "High"]
    ufp_estimate: int
    note: str
    starter_stack: list[str]


class ExpertHelpers(StrictModel):
    sdlc_suggestion: SDLCSuggestion
    make_vs_buy: list[MakeVsBuyItem]
    rough_fp: RoughFP


class AnalyzeResponse(StrictModel):
    view_mode: Literal["User View", "System View"]
    confirmed: list[ConfirmedItem]
    unclear: list[UnclearItem]
    missing: list[MissingItem]
    draft_brief: DraftBrief
    expert_helpers: ExpertHelpers
