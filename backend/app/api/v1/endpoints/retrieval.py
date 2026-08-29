"""Retrieve source chunks to ground question generation."""

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import Chunk, Document, DocumentStatus
from app.db.session import get_db
from app.schemas.retrieval import RetrievedChunk, RetrievalRequest, RetrievalResponse
from app.services.embeddings.local import EmbeddingUnavailableError, LocalEmbeddingProvider
from app.services.retrieval import RetrievalCandidate, rank_candidates


router = APIRouter(tags=["retrieval"])


@router.post("/retrieve", response_model=RetrievalResponse, summary="Retrieve relevant source chunks")
def retrieve_chunks(payload: RetrievalRequest, db: Session = Depends(get_db)) -> RetrievalResponse:
    """Run filtered semantic search with lexical fallback for unindexed chunks."""

    statement = (
        select(Chunk, Document)
        .join(Document, Chunk.document_id == Document.id)
        .where(Document.status == DocumentStatus.READY)
    )
    if payload.subject_id is not None:
        statement = statement.where(Document.subject_id == payload.subject_id)

    rows = []
    if payload.unit and payload.unit.strip():
        u = payload.unit.strip()
        u_clean = u.lower().replace("unit", "").replace("-", "").replace("_", "").strip()
        unit_filter = (
            (Document.unit == u)
            | (Document.unit.ilike(f"%{u}%"))
        )
        if u_clean:
            unit_filter = unit_filter | (Document.unit.ilike(f"%{u_clean}%"))
        rows = db.execute(statement.where(unit_filter).order_by(Document.id, Chunk.index)).all()

    if not rows:
        rows = db.execute(statement.order_by(Document.id, Chunk.index)).all()

    if not rows:
        return RetrievalResponse(chunks=[])

    query = (payload.topic or payload.unit or "").strip()
    candidates = [
        RetrievalCandidate(
            chunk_id=str(chunk.id),
            text=chunk.text,
            embedding=chunk.embedding or [],
            metadata={"document": document, "heading": (chunk.metadata_ or {}).get("heading")},
        )
        for chunk, document in rows
    ]
    query_embedding = _embed_query(query, candidates)
    ranked = rank_candidates(
        query,
        query_embedding,
        candidates,
        top_k=payload.top_k,
        minimum_score=payload.minimum_score if query else 0,
    )

    response_chunks: list[RetrievedChunk] = []
    for result in ranked:
        document = result.candidate.metadata["document"]
        response_chunks.append(
            RetrievedChunk(
                chunk_id=int(result.candidate.chunk_id),
                text=result.candidate.text,
                score=round(result.score, 4),
                source_doc=document.filename,
                subject_id=document.subject_id,
                unit=document.unit,
                heading=result.candidate.metadata["heading"],
            )
        )
    return RetrievalResponse(chunks=response_chunks)


def _embed_query(query: str, candidates: list[RetrievalCandidate]) -> list[float]:
    if not query or not any(candidate.embedding for candidate in candidates):
        return []
    try:
        return LocalEmbeddingProvider().embed_query(query)
    except (EmbeddingUnavailableError, OSError):
        return []
