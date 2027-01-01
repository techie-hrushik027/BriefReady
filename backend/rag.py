import json
import math
import os
import re
from collections import Counter
from pathlib import Path
from threading import Lock

import numpy as np


_RULES = json.loads(
    Path(__file__).with_name("knowledge_base.json").read_text(encoding="utf-8")
)
_REQUIRED_FIELDS = {"id", "standard", "title", "text"}
if not isinstance(_RULES, list) or any(
    not isinstance(rule, dict) or not _REQUIRED_FIELDS.issubset(rule)
    for rule in _RULES
):
    raise ValueError("knowledge_base.json has an invalid rule structure")

_DOCUMENTS = [
    " ".join((rule["standard"], rule["title"], rule["text"])) for rule in _RULES
]


def _tokens(text: str) -> list[str]:
    return re.findall(r"\w+", text.casefold())


_VOCABULARY = sorted(
    {token for document in _DOCUMENTS for token in _tokens(document)}
)
_VOCAB_INDEX = {token: index for index, token in enumerate(_VOCABULARY)}
_BOW_MATRIX = np.zeros((len(_RULES), len(_VOCABULARY)), dtype=np.float32)
for _row, _document in enumerate(_DOCUMENTS):
    for _token, _count in Counter(_tokens(_document)).items():
        _BOW_MATRIX[_row, _VOCAB_INDEX[_token]] = _count
_BOW_NORMS = np.linalg.norm(_BOW_MATRIX, axis=1)
_BOW_MATRIX /= np.maximum(_BOW_NORMS[:, None], 1e-12)
_BM25_TERMS = [Counter(_tokens(document)) for document in _DOCUMENTS]
_BM25_LENGTHS = [sum(terms.values()) for terms in _BM25_TERMS]
_BM25_AVERAGE_LENGTH = sum(_BM25_LENGTHS) / max(1, len(_BM25_LENGTHS))
_BM25_DOCUMENT_FREQUENCY = Counter(
    term for terms in _BM25_TERMS for term in terms
)


def get_api_keys() -> list[str]:
    configured = os.getenv("GEMINI_API_KEYS")
    if configured is None:
        configured = os.getenv("GEMINI_API_KEY", "")
    return [key.strip() for key in configured.split(",") if key.strip()]


def is_quota_error(error: Exception) -> bool:
    code = getattr(error, "code", None)
    status_code = getattr(error, "status_code", None)
    code_text = str(code).upper()
    status_text = str(status_code).upper()
    if (
        code == 429
        or status_code == 429
        or "429" in code_text
        or "429" in status_text
        or "RESOURCE_EXHAUSTED" in code_text
        or "RESOURCE_EXHAUSTED" in status_text
    ):
        return True
    error_name = type(error).__name__.casefold()
    message = str(error).casefold()
    return (
        "resourceexhausted" in error_name
        or "toomanyrequests" in error_name
        or any(
            marker in message
            for marker in (
                "429",
                "resource_exhausted",
                "resource exhausted",
                "quota",
                "rate limit",
                "rate-limit",
                "rate_limit",
                "ratelimit",
                "too many requests",
            )
        )
    )


genai_config_lock = Lock()
_embedding_rotation_lock = Lock()
_next_embedding_key_index = 0


def _next_embedding_key(keys: list[str]) -> str:
    global _next_embedding_key_index
    with _embedding_rotation_lock:
        index = _next_embedding_key_index % len(keys)
        _next_embedding_key_index = (index + 1) % len(keys)
    return keys[index]


try:
    import faiss as _faiss
except ImportError:
    _faiss = None

_GENAI = None
if get_api_keys():
    try:
        import google.generativeai as _GENAI
    except Exception:
        _GENAI = None


def _embedding_response(text: str, task_type: str) -> dict:
    keys = get_api_keys()
    if _GENAI is None or not keys:
        raise RuntimeError("Embedding provider unavailable")

    for _ in range(len(keys)):
        api_key = _next_embedding_key(keys)
        try:
            with genai_config_lock:
                _GENAI.configure(api_key=api_key)
                return _GENAI.embed_content(
                    model="models/text-embedding-004",
                    content=text,
                    task_type=task_type,
                )
        except Exception as error:
            if not is_quota_error(error):
                raise
    raise RuntimeError("Embedding keys are quota-limited")


def _normalized_embedding(text: str, task_type: str) -> np.ndarray:
    response = _embedding_response(text, task_type)
    vector = np.asarray(response["embedding"], dtype=np.float32)
    norm = float(np.linalg.norm(vector))
    if vector.ndim != 1 or vector.size == 0 or not np.isfinite(norm) or norm == 0:
        raise ValueError("Embedding provider returned an invalid vector")
    return vector / norm


def _build_faiss_index():
    if _faiss is None or _GENAI is None or not _RULES:
        return None, None
    try:
        vectors = np.stack(
            [
                _normalized_embedding(document, "retrieval_document")
                for document in _DOCUMENTS
            ]
        )
        index = _faiss.IndexFlatIP(vectors.shape[1])
        index.add(vectors)
        return index, vectors.shape[1]
    except Exception:
        return None, None


_FAISS_INDEX, _EMBEDDING_DIMENSION = _build_faiss_index()


def _bag_of_words_scores(query_text: str) -> np.ndarray:
    query = np.zeros(len(_VOCABULARY), dtype=np.float32)
    for token, count in Counter(_tokens(query_text)).items():
        position = _VOCAB_INDEX.get(token)
        if position is not None:
            query[position] = count
    norm = float(np.linalg.norm(query))
    return _BOW_MATRIX @ (query / norm) if norm else np.zeros(len(_RULES))


def _dense_ranking(query_text: str) -> list[int]:
    if _FAISS_INDEX is not None:
        try:
            query = _normalized_embedding(query_text, "retrieval_query")
            if query.size == _EMBEDDING_DIMENSION:
                scores, indices = _FAISS_INDEX.search(
                    query.reshape(1, -1), len(_RULES)
                )
                ranked = [
                    (int(index), float(score))
                    for index, score in zip(indices[0], scores[0])
                    if index >= 0
                ]
                ranked.sort(key=lambda result: (-result[1], result[0]))
                return [index for index, _ in ranked]
        except Exception:
            pass
    scores = _bag_of_words_scores(query_text)
    return np.argsort(-scores, kind="mergesort").tolist()


def _bm25_ranking(query_text: str) -> list[int]:
    query_terms = Counter(_tokens(query_text))
    count = len(_DOCUMENTS)
    scores = [0.0] * count
    for index, document_terms in enumerate(_BM25_TERMS):
        length = _BM25_LENGTHS[index]
        for term, query_frequency in query_terms.items():
            frequency = document_terms.get(term, 0)
            if not frequency:
                continue
            document_frequency = _BM25_DOCUMENT_FREQUENCY[term]
            inverse_frequency = math.log(
                1.0 + (count - document_frequency + 0.5) / (document_frequency + 0.5)
            )
            denominator = frequency + 1.5 * (
                1.0 - 0.75 + 0.75 * length / max(_BM25_AVERAGE_LENGTH, 1.0)
            )
            scores[index] += (
                query_frequency
                * inverse_frequency
                * frequency
                * 2.5
                / denominator
            )
    return sorted(range(count), key=lambda index: (-scores[index], index))


def _public_rule(rule: dict) -> dict:
    return {field: rule[field] for field in ("id", "standard", "title", "text")}


def retrieve_rules(query_text: str, top_k: int = 3) -> list[dict]:
    if top_k <= 0 or not query_text.strip() or not _RULES:
        return []
    limit = min(top_k, len(_RULES))
    dense_ranking = _dense_ranking(query_text)
    bm25_ranking = _bm25_ranking(query_text)
    dense_ranks = {index: rank for rank, index in enumerate(dense_ranking, 1)}
    bm25_ranks = {index: rank for rank, index in enumerate(bm25_ranking, 1)}
    fused = sorted(
        range(len(_RULES)),
        key=lambda index: (
            -(
                0.7 / (60 + dense_ranks[index])
                + 0.3 / (60 + bm25_ranks[index])
            ),
            index,
        ),
    )[:limit]
    results = []
    for index in fused:
        rule = _public_rule(_RULES[index])
        rule["retrieval_mode"] = "hybrid_rrf"
        results.append(rule)
    return results
