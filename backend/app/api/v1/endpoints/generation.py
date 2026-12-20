from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import Chunk, Document, DocumentStatus, Question, QuestionStatus
from app.db.session import get_db
from app.schemas.generation import GenerationRequest, GenerationResponse
from app.services.generation import generate_questions
from app.services.generation.service import GenerationContext
from app.services.question_bank.deduplication import approved_pool, find_duplicate
from app.services.retrieval import RetrievalCandidate, rank_candidates


router = APIRouter(tags=["generation"])


@router.post("/generate", response_model=GenerationResponse, summary="Generate grounded questions")
def generate(payload: GenerationRequest, db: Session = Depends(get_db)) -> GenerationResponse:
    if payload.document_id is not None:
        document = db.get(Document, payload.document_id)
        if document is None:
            raise HTTPException(status_code=404, detail="Study material not found.")
        if document.status != DocumentStatus.READY:
            raise HTTPException(status_code=409, detail="Study material is not ready yet.")

    base_statement = (
        select(Chunk)
        .join(Document, Chunk.document_id == Document.id)
        .where(Document.status == DocumentStatus.READY)
    )
    if payload.document_id is not None:
        base_statement = base_statement.where(Document.id == payload.document_id)

    statement = base_statement
    if payload.subject_id is not None:
        statement = statement.where(Document.subject_id == payload.subject_id)

    chunks = []
    if payload.unit and payload.unit.strip():
        u = payload.unit.strip()
        u_clean = u.lower().replace("unit", "").replace("-", "").replace("_", "").strip()
        unit_filter = (
            (Document.unit == u)
            | (Document.unit.ilike(f"%{u}%"))
        )
        if u_clean:
            unit_filter = unit_filter | (Document.unit.ilike(f"%{u_clean}%"))
        
        chunks = db.scalars(statement.where(unit_filter).order_by(Chunk.document_id, Chunk.index)).all()

    if not chunks:
        chunks = db.scalars(statement.order_by(Chunk.document_id, Chunk.index)).all()

    if not chunks:
        chunks = db.scalars(base_statement.order_by(Chunk.document_id, Chunk.index)).all()

    if not chunks:
        raise HTTPException(
            status_code=404,
            detail="No ready study materials found. Please upload a PDF/DOCX document in Study Materials first and wait for extraction to finish.",
        )

    candidates = [
        RetrievalCandidate(chunk_id=str(chunk.id), text=chunk.text, embedding=chunk.embedding or [])
        for chunk in chunks
    ]
    query = (payload.topic or payload.unit or "").strip()
    ranked = rank_candidates(query, [], candidates, top_k=max(payload.count, 5), minimum_score=0)
    contexts = [GenerationContext(chunk_id=int(result.candidate.chunk_id), text=result.candidate.text) for result in ranked]
    try:
        generated = generate_questions(payload, contexts)
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    approved = approved_pool(list(db.scalars(select(Question)).all()))
    persisted = []
    for item in generated:
        duplicate = find_duplicate(item.question_text, approved)
        question = Question(
            subject_id=payload.subject_id,
            unit=payload.unit,
            question_text=item.question_text,
            question_type=item.type,
            options=item.options,
            correct_answer=item.correct_answer,
            marks=item.marks,
            difficulty=item.difficulty,
            bloom_level=item.bloom_level,
            source_chunk_ids=item.source_chunk_ids,
            status=QuestionStatus.DUPLICATE if duplicate else QuestionStatus.PENDING,
            duplicate_of_id=duplicate.id if duplicate else None,
        )
        db.add(question)
        db.flush()
        item.id = question.id
        persisted.append(item)
    db.commit()
    return GenerationResponse(questions=persisted)
