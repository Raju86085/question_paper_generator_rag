"""Small dependency-free hybrid ranking implementation for the MVP."""

from __future__ import annotations

from collections import Counter
from collections.abc import Iterable, Sequence
from dataclasses import dataclass, field
from math import log, sqrt
import re
from typing import Any


_TERM = re.compile(r"[a-zA-Z0-9_]{2,}")


@dataclass(frozen=True, slots=True)
class RetrievalCandidate:
    chunk_id: str
    text: str
    embedding: Sequence[float]
    metadata: dict[str, Any] = field(default_factory=dict)


@dataclass(frozen=True, slots=True)
class ScoredCandidate:
    candidate: RetrievalCandidate
    score: float
    vector_score: float
    keyword_score: float


def rank_candidates(
    query: str,
    query_embedding: Sequence[float],
    candidates: Iterable[RetrievalCandidate],
    *,
    top_k: int = 5,
    minimum_score: float = 0.15,
    vector_weight: float = 0.7,
) -> list[ScoredCandidate]:
    """Combine cosine similarity and TF-IDF-style keyword recall.

    Metadata filtering belongs in the database query before candidates are passed
    here. This keeps vector-store adapters replaceable and the ranking testable.
    """

    if top_k <= 0:
        return []
    if not 0 <= vector_weight <= 1:
        raise ValueError("vector_weight must be between zero and one")

    items = list(candidates)
    if not items:
        return []
    query_terms = _terms(query)
    document_frequencies = _document_frequencies(item.text for item in items)
    total_documents = len(items)

    has_vectors = bool(query_embedding) and any(len(item.embedding) == len(query_embedding) for item in items)
    effective_vector_weight = vector_weight if has_vectors else 0.0

    scored: list[ScoredCandidate] = []
    for item in items:
        vector_score = max(_cosine_similarity(query_embedding, item.embedding), 0.0) if has_vectors else 0.0
        keyword_score = _keyword_score(query_terms, item.text, document_frequencies, total_documents)
        score = effective_vector_weight * vector_score + (1.0 - effective_vector_weight) * keyword_score
        if score >= minimum_score:
            scored.append(ScoredCandidate(item, score, vector_score, keyword_score))

    return sorted(scored, key=lambda result: result.score, reverse=True)[:top_k]


def _cosine_similarity(left: Sequence[float], right: Sequence[float]) -> float:
    if len(left) != len(right) or not left:
        return 0.0
    dot = sum(a * b for a, b in zip(left, right))
    left_norm = sqrt(sum(a * a for a in left))
    right_norm = sqrt(sum(b * b for b in right))
    if not left_norm or not right_norm:
        return 0.0
    return dot / (left_norm * right_norm)


def _terms(value: str) -> list[str]:
    return _TERM.findall(value.casefold())


def _document_frequencies(texts: Iterable[str]) -> Counter[str]:
    frequencies: Counter[str] = Counter()
    for text in texts:
        frequencies.update(set(_terms(text)))
    return frequencies


def _keyword_score(query_terms: list[str], text: str, frequencies: Counter[str], total_documents: int) -> float:
    if not query_terms:
        return 0.0
    terms = _terms(text)
    if not terms:
        return 0.0
    counts = Counter(terms)
    maximum = sum(log((total_documents + 1) / (frequencies[term] + 1)) + 1 for term in set(query_terms))
    if not maximum:
        return 0.0
    score = 0.0
    for term in set(query_terms):
        if term in counts:
            idf = log((total_documents + 1) / (frequencies[term] + 1)) + 1
            score += (counts[term] / len(terms)) * idf
    return min(score / maximum * 4, 1.0)
