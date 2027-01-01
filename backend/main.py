import asyncio
import os
from threading import Lock

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from google import genai
from google.genai import errors as genai_errors
from google.genai import types
from pydantic import ValidationError

try:
    from .rules import build_system_prompt
    from .schemas import AnalyzeRequest, AnalyzeResponse
    from .verifier import verify_quotes
except ImportError:
    from rules import build_system_prompt
    from schemas import AnalyzeRequest, AnalyzeResponse
    from verifier import verify_quotes


load_dotenv()

app = FastAPI()
allowed_origins = [
    origin.strip()
    for origin in os.getenv("ALLOWED_ORIGINS", "*").split(",")
    if origin.strip()
]
allowed_origins = allowed_origins or ["*"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials="*" not in allowed_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)

_rotation_lock = Lock()
_next_key_index = 0


def _configured_api_keys() -> list[str]:
    configured_keys = os.getenv("GEMINI_API_KEYS")
    if configured_keys is None:
        configured_keys = os.getenv("GEMINI_API_KEY", "")
    return [key.strip() for key in configured_keys.split(",") if key.strip()][:4]


def _is_quota_error(error: Exception) -> bool:
    code = getattr(error, "code", None)
    status_code = getattr(error, "status_code", None)
    if (
        code == 429
        or status_code == 429
        or str(code).upper() in {"429", "RESOURCE_EXHAUSTED"}
    ):
        return True

    message = " ".join(
        (
            str(getattr(error, "message", "")),
            str(error),
        )
    ).lower()
    return any(
        marker in message
        for marker in (
            "quota",
            "resource_exhausted",
            "rate limit",
            "rate-limit",
            "too many requests",
        )
    )


def _generate_analysis(request: AnalyzeRequest) -> AnalyzeResponse:
    global _next_key_index

    api_keys = _configured_api_keys()
    if not api_keys:
        raise HTTPException(
            status_code=500,
            detail="Gemini API keys are not configured.",
        )

    with _rotation_lock:
        start_index = _next_key_index % len(api_keys)
        _next_key_index = (start_index + 1) % len(api_keys)

    for offset in range(len(api_keys)):
        api_key = api_keys[(start_index + offset) % len(api_keys)]
        try:
            client = genai.Client(api_key=api_key)
            result = client.models.generate_content(
                model="gemini-2.5-flash",
                contents=request.raw_text,
                config=types.GenerateContentConfig(
                    system_instruction=build_system_prompt(
                        request.sent_by,
                        request.read_by,
                    ),
                    temperature=0.0,
                    response_mime_type="application/json",
                    response_schema=AnalyzeResponse,
                ),
            )

            parsed_response = getattr(result, "parsed", None)
            if parsed_response is not None:
                return AnalyzeResponse.model_validate(parsed_response)

            response_text = getattr(result, "text", None)
            if not response_text:
                raise HTTPException(
                    status_code=502,
                    detail="The analysis service returned no structured response.",
                )
            return AnalyzeResponse.model_validate_json(response_text)
        except genai_errors.APIError as error:
            if _is_quota_error(error):
                continue
            raise HTTPException(
                status_code=502,
                detail="The analysis service could not process the request.",
            ) from None
        except ValidationError:
            raise HTTPException(
                status_code=502,
                detail="The analysis service returned an invalid response.",
            ) from None
        except HTTPException:
            raise
        except Exception:
            raise HTTPException(
                status_code=502,
                detail="The analysis service could not process the request.",
            ) from None

    raise HTTPException(
        status_code=503,
        detail="All configured Gemini keys are temporarily rate-limited.",
    )


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/analyze", response_model=AnalyzeResponse)
async def analyze(request: AnalyzeRequest) -> AnalyzeResponse:
    if not request.raw_text.strip():
        raise HTTPException(
            status_code=400,
            detail="raw_text must not be empty.",
        )

    parsed = await asyncio.to_thread(_generate_analysis, request)
    return verify_quotes(parsed, request.raw_text)
