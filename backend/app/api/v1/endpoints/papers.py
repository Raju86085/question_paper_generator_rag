from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import FileResponse
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.config import settings
from app.db.models import Paper, PaperQuestion, Question, QuestionStatus
from app.db.session import get_db
from app.schemas.paper import PaperAssembleRequest, PaperQuestionRead, PaperRead
from app.services.assembly import select_questions
from app.services.exports.docx import export_docx
from app.services.exports.pdf import export_pdf


router = APIRouter(prefix="/papers", tags=["papers"])


def _paper_response(paper: Paper, warnings: list[str]) -> PaperRead:
    items = sorted(paper.questions, key=lambda item: item.position)
    return PaperRead(
        paper_id=paper.id,
        total_marks=paper.total_marks,
        warnings=warnings,
        questions=[
            PaperQuestionRead(
                position=item.position,
                section=item.section,
                question_id=item.question.id,
                question_text=item.question.question_text,
                marks=item.question.marks,
                question_type=item.question.question_type,
                options=item.question.options,
                correct_answer=item.question.correct_answer,
            )
            for item in items
        ],
    )


@router.post("/assemble", response_model=PaperRead)
def assemble_paper(payload: PaperAssembleRequest, db: Session = Depends(get_db)) -> PaperRead:
    statement = select(Question).where(Question.status == QuestionStatus.APPROVED)
    if payload.subject_id is not None:
        statement = statement.where(Question.subject_id == payload.subject_id)
    approved = list(db.scalars(statement).all())
    selected, warnings = select_questions(approved, payload.blueprint)
    if not selected:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="No approved questions match this blueprint. Generate questions and approve them before assembling a paper.",
        )
    paper = Paper(subject_id=payload.subject_id, blueprint=payload.blueprint.model_dump(), total_marks=sum(item.marks for item in selected))
    db.add(paper)
    db.flush()
    for position, question in enumerate(selected, start=1):
        db.add(PaperQuestion(paper_id=paper.id, question_id=question.id, position=position, section=question.question_type))
    db.commit()
    db.refresh(paper)
    return _paper_response(paper, warnings)


@router.get("/{paper_id}", response_model=PaperRead)
def get_paper(paper_id: int, db: Session = Depends(get_db)) -> PaperRead:
    statement = select(Paper).options(joinedload(Paper.questions).joinedload(PaperQuestion.question)).where(Paper.id == paper_id)
    paper = db.execute(statement).unique().scalar_one_or_none()
    if paper is None:
        raise HTTPException(status_code=404, detail="Paper not found")
    return _paper_response(paper, [])


@router.api_route(
    "/{paper_id}/export",
    methods=["GET", "POST"],
    operation_id="export_paper",
    summary="Download the assembled paper, optionally with its answer key",
)
def export_paper(
    paper_id: int,
    format: str = Query(pattern="^(pdf|docx)$"),
    include_answer_key: bool = Query(default=False, description="Append a separate answer key page."),
    db: Session = Depends(get_db),
) -> FileResponse:
    statement = select(Paper).options(joinedload(Paper.questions).joinedload(PaperQuestion.question)).where(Paper.id == paper_id)
    paper = db.execute(statement).unique().scalar_one_or_none()
    if paper is None:
        raise HTTPException(status_code=404, detail="Paper not found")
    export_directory = settings.storage_root / "exports"
    export_directory.mkdir(parents=True, exist_ok=True)
    if format == "pdf":
        path = export_pdf(paper, export_directory, include_answer_key=include_answer_key)
        media_type = "application/pdf"
    else:
        path = export_docx(paper, export_directory, include_answer_key=include_answer_key)
        media_type = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    return FileResponse(path, media_type=media_type, filename=Path(path).name)
