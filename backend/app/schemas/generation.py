from typing import Literal

from pydantic import BaseModel, Field, model_validator


QuestionType = Literal["mcq", "short_answer", "long_answer", "numerical"]
Difficulty = Literal["easy", "medium", "hard"]
BloomLevel = Literal["remember", "understand", "apply", "analyze", "evaluate", "create"]


class GenerationRequest(BaseModel):
    document_id: int | None = Field(default=None, ge=1)
    subject_id: int | None = Field(default=None, ge=1)
    unit: str | None = Field(default=None, min_length=1, max_length=255)
    topic: str | None = Field(default=None, min_length=2, max_length=500)
    question_type: QuestionType = "short_answer"
    difficulty: Difficulty = "medium"
    bloom_level: BloomLevel = "understand"
    marks: int = Field(default=5, ge=1, le=100)
    count: int = Field(default=1, ge=1, le=20)
    minimum_score: float = Field(
        default=0.1,
        ge=0,
        le=1,
        description="Relevance floor for grounding chunks. Relaxed automatically if nothing clears it.",
    )

    @model_validator(mode="after")
    def require_scope(self) -> "GenerationRequest":
<<<<<<< HEAD
        if not self.document_id and not self.unit and not self.topic:
            raise ValueError("document_id, unit, or topic is required")
=======
        if not self.subject_id and not self.unit and not self.topic:
            raise ValueError("subject, unit or topic is required")
>>>>>>> 1a813fb4eaff5c2916cba797b388b19cb15c96ad
        return self


class GeneratedQuestion(BaseModel):
    id: int | None = None
    question_text: str
    type: QuestionType
    options: list[str] | None = None
    correct_answer: str | None = None
    marks: int
    difficulty: Difficulty
    bloom_level: BloomLevel
    source_chunk_ids: list[int]


class GenerationResponse(BaseModel):
    questions: list[GeneratedQuestion]
    provider: str = Field(default="template", description="The generator that produced these questions.")
