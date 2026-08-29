from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


QuestionStatus = Literal["pending", "approved", "rejected", "duplicate"]


class QuestionRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    subject_id: int | None
    unit: str | None
    question_text: str
    question_type: str
    options: list[str] | None
    correct_answer: str | None
    marks: int
    difficulty: str
    bloom_level: str
    source_chunk_ids: list[int]
    status: QuestionStatus
    duplicate_of_id: int | None
    created_at: datetime
    updated_at: datetime


class QuestionUpdate(BaseModel):
    question_text: str | None = Field(default=None, min_length=3)
    options: list[str] | None = None
    correct_answer: str | None = None
    marks: int | None = Field(default=None, ge=1, le=100)
