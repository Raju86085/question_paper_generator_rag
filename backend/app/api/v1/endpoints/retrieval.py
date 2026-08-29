"""Retrieve source chunks to ground question generation."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.retrieval import RetrievedChunk, RetrievalRequest, RetrievalResponse
from app.services.retrieval import fetch_ranked_context


router = APIRouter(tags=["retrieval"])


@router.post("/retrieve", response_model=RetrievalResponse, summary="Retrieve relevant source chunks")
def retrieve_chunks(payload: RetrievalRequest, db: Session = Depends(get_db)) -> RetrievalResponse:
    """Run filtered semantic search with lexical fallback for unindexed chunks."""

    outcome = fetch_ranked_context(
        db,
        subject_id=payload.subject_id,
        unit=payload.unit,
        topic=payload.topic,
        top_k=payload.top_k,
        minimum_score=payload.minimum_score,
    )
    return RetrievalResponse(
        chunks=[
            RetrievedChunk(
                chunk_id=item.chunk_id,
                text=item.text,
                score=round(item.score, 4),
                source_doc=item.document.filename,
                subject_id=item.document.subject_id,
                unit=item.document.unit,
                heading=item.heading,
            )
            for item in outcome.contexts
        ],
        semantic_search_used=outcome.semantic,
    )
