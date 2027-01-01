from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict


class StrictModel(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)


class AnalyzeRequest(StrictModel):
    raw_text: str
    sent_by: str
    read_by: str


class ConfirmedItem(StrictModel):
    req_id: str
    category: Literal[
        "Deliverable",
        "Feature",
        "Constraint",
        "Date",
        "Responsibility",
    ]
    exact_quote: str
    req_type: Literal["FR", "NFR"]
    nfr_category: Optional[str] = None
    view_type: Literal["User View", "System View"]
    statement: str


class UnclearItem(StrictModel):
    req_id: str
    exact_quote: str
    vague_term: str
    cannot_decide: str
    suggested_rewrite: str
    rewrite_note: str = "Suggested - not fact"


class MissingItem(StrictModel):
    req_id: str
    missing_category: str
    decision_unsettled: str
    status: str = "[To be confirmed]"
    client_question: str
    priority: Literal["P0", "P1", "P2"]


class MakeVsBuyItem(StrictModel):
    requirement: str
    recommendation: Literal["Make", "Buy", "Hybrid"]
    checklist_question: str


class ExpertHelpers(StrictModel):
    sdlc_model: str
    sdlc_reason: str
    make_vs_buy: list[MakeVsBuyItem]
    fp_complexity: Literal["Low", "Medium", "High"]
    fp_rationale: str
    starter_tools: list[str]


class AnalyzeResponse(StrictModel):
    detected_view: Literal["User View", "System View"]
    confirmed: list[ConfirmedItem]
    unclear: list[UnclearItem]
    missing: list[MissingItem]
    helpers: ExpertHelpers
    downgraded_count: int = 0