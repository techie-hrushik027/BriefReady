import json
import os
import re
from collections import Counter
from pathlib import Path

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
_VOCABULARY = sorted(
    {token for document in _DOCUMENTS for token in re.findall(r"\w+", document.casefold())}
)
_VOCAB_INDEX = {token: index for index, token in enumerate(_VOCABULARY)}
_BOW_MATRIX = np.zeros((len(_RULES), len(_VOCABULARY)), dtype=np.float32)
for _row, _document in enumerate(_DOCUMENTS):
    for _token, _count in Counter(re.findall(r"\w+", _document.casefold())).items():
        _BOW_MATRIX[_row, _VOCAB_INDEX[_token]] = _count
_BOW_NORMS = np.linalg.norm(_BOW_MATRIX, axis=1)
_BOW_MATRIX /= np.maximum(_BOW_NORMS[:, None], 1e-12)

try:
    import faiss as _faiss
except ImportError:
    _faiss = None

_GENAI = None
_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
if _API_KEY:
    try:
        import google.generativeai as _GENAI

        _GENAI.configure(api_key=_API_KEY)
    except Exception:
        _GENAI = None


def _normalized_embedding(text: str, task_type: str) -> np.ndarray:
    if _GENAI is None:
        raise RuntimeError("Embedding provider unavailable")
    response = _GENAI.embed_content(
        model="models/text-embedding-004",
        content=text,
        task_type=task_type,
    )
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


def _bag_of_words_search(query_text: str, limit: int) -> list[dict]:
    query = np.zeros(len(_VOCABULARY), dtype=np.float32)
    for token, count in Counter(re.findall(r"\w+", query_text.casefold())).items():
        position = _VOCAB_INDEX.get(token)
        if position is not None:
            query[position] = count
    norm = float(np.linalg.norm(query))
    scores = _BOW_MATRIX @ (query / norm) if norm else np.zeros(len(_RULES))
    indices = np.argsort(-scores, kind="stable")[:limit]
    return [_public_rule(_RULES[int(index)]) for index in indices]


def _public_rule(rule: dict) -> dict:
    return {field: rule[field] for field in ("id", "standard", "title", "text")}


def retrieve_rules(query_text: str, top_k: int = 3) -> list[dict]:
    if top_k <= 0 or not query_text.strip() or not _RULES:
        return []
    limit = min(top_k, len(_RULES))
    if _FAISS_INDEX is not None:
        try:
            query = _normalized_embedding(query_text, "retrieval_query")
            if query.size == _EMBEDDING_DIMENSION:
                _, indices = _FAISS_INDEX.search(query.reshape(1, -1), limit)
                return [_public_rule(_RULES[int(index)]) for index in indices[0]]
        except Exception:
            pass
    return _bag_of_words_search(query_text, limit)
