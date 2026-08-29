from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.db.models import Subject
from app.db.session import get_db
from app.schemas.subject import SubjectCreate, SubjectListResponse, SubjectRead, SubjectUpdate

router = APIRouter(tags=["subjects"])


@router.get("", response_model=SubjectListResponse, summary="List subjects")
def list_subjects(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=100, ge=1, le=200),
    db: Session = Depends(get_db),
) -> SubjectListResponse:
    total = db.scalar(select(func.count()).select_from(Subject)) or 0
    subjects = db.scalars(select(Subject).order_by(Subject.name).offset(skip).limit(limit)).all()
    return SubjectListResponse(items=subjects, total=total)


@router.post("", response_model=SubjectRead, status_code=status.HTTP_201_CREATED, summary="Create a subject")
def create_subject(payload: SubjectCreate, db: Session = Depends(get_db)) -> Subject:
    subject = Subject(**payload.model_dump())
    db.add(subject)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Subject name or code already exists") from exc
    db.refresh(subject)
    return subject


@router.get("/{subject_id}", response_model=SubjectRead, summary="Get a subject")
def get_subject(subject_id: int, db: Session = Depends(get_db)) -> Subject:
    subject = db.get(Subject, subject_id)
    if subject is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subject not found")
    return subject


@router.patch("/{subject_id}", response_model=SubjectRead, summary="Update a subject")
def update_subject(subject_id: int, payload: SubjectUpdate, db: Session = Depends(get_db)) -> Subject:
    subject = db.get(Subject, subject_id)
    if subject is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subject not found")

    updates = payload.model_dump(exclude_unset=True)
    if "name" in updates and updates["name"] is None:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Subject name cannot be empty")
    for field, value in updates.items():
        setattr(subject, field, value)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Subject name or code already exists") from exc
    db.refresh(subject)
    return subject
