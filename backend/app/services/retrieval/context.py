"""Chunk retrieval shared by the /retrieve and /generate endpoints.

Both endpoints must rank chunks the same way; keeping the query here prevents
one path from silently losing semantic search while the other keeps it.
"""

from __future__ import annotations

from dataclasses import dataclass

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import Chunk, Document, DocumentStatus
from app.services.embeddings.local import (
    EmbeddingUnavailableError,
    LocalEmbeddingProvider,
)
from app.services.retrieval.hybrid import RetrievalCandidate, rank_candidates


@dataclass(frozen=True, slots=True)
class RetrievedContext:
    """A ranked chunk together with the document it came from."""

    chunk_id: int
    text: str
    score: float
    heading: str | None
    document: Document


@dataclass(frozen=True, slots=True)
class RetrievalOutcome:
    """Ranked context plus how it was ranked, so callers can report honestly."""

    contexts: list[RetrievedContext]
    semantic: bool
    candidate_count: int


def fetch_ranked_context(
    db: Session,
    *,
    subject_id: int | None = None,
    unit: str | None = None,
    topic: str | None = None,
    top_k: int = 5,
    minimum_score: float = 0.15,
) -> RetrievalOutcome:
    """Select candidate chunks by metadata, then rank them by hybrid relevance."""

    rows = _candidate_rows(db, subject_id=subject_id, unit=unit)
    if not rows:
        return RetrievalOutcome(contexts=[], semantic=False, candidate_count=0)

    candidates = [
        RetrievalCandidate(
            chunk_id=str(chunk.id),
            text=chunk.text,
            embedding=chunk.embedding or [],
            metadata={
                "document": document,
                "heading": (chunk.metadata_ or {}).get("heading"),
            },
        )
        for chunk, document in rows
    ]

    query = (topic or unit or "").strip()
    query_embedding = embed_query(query, candidates)
    ranked = rank_candidates(
        query,
        query_embedding,
        candidates,
        top_k=top_k,
        minimum_score=minimum_score if query else 0.0,
    )

    return RetrievalOutcome(
        contexts=[
            RetrievedContext(
                chunk_id=int(result.candidate.chunk_id),
                text=result.candidate.text,
                score=result.score,
                heading=result.candidate.metadata["heading"],
                document=result.candidate.metadata["document"],
            )
            for result in ranked
        ],
        semantic=bool(query_embedding),
        candidate_count=len(candidates),
    )


def _candidate_rows(db: Session, *, subject_id: int | None, unit: str | None):
    """Narrow to ready chunks, matching the requested unit without crossing unit boundaries."""

    statement = (
        select(Chunk, Document)
        .join(Document, Chunk.document_id == Document.id)
        .where(Document.status == DocumentStatus.READY)
    )
    if subject_id is not None:
        statement = statement.where(Document.subject_id == subject_id)

    if unit and unit.strip():
        rows = db.execute(
            statement.where(_unit_filter(unit.strip())).order_by(
                Document.id, Chunk.index
            )
        ).all()
        return rows

    return db.execute(statement.order_by(Document.id, Chunk.index)).all()


def _unit_filter(unit: str):
    """Match 'Unit 1', 'unit-1', and '1' against however the unit was recorded."""

    from sqlalchemy import func

    normalised = func.lower(
        func.replace(
            func.replace(
                func.replace(func.lower(func.trim(Document.unit)), "unit", ""), "-", ""
            ),
            "_",
            "",
        )
    )
    bare = unit.casefold().replace("unit", "").replace("-", "").replace("_", "").strip()
    return func.trim(normalised) == bare


def embed_query(query: str, candidates: list[RetrievalCandidate]) -> list[float]:
    """Embed the query, but only when there are stored vectors worth comparing to."""

    if not query or not any(candidate.embedding for candidate in candidates):
        return []
    try:
        return LocalEmbeddingProvider().embed_query(query)
    except (EmbeddingUnavailableError, OSError):
        return []
