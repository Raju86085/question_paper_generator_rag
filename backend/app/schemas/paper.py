from pydantic import BaseModel, Field


class Blueprint(BaseModel):
    total_marks: int = Field(ge=1, le=1_000)
    unit_weightage: dict[str, int] = Field(default_factory=dict)
    type_mix: dict[str, int] = Field(default_factory=dict)
    difficulty_ratio: dict[str, float] = Field(default_factory=dict)


class PaperAssembleRequest(BaseModel):
    subject_id: int | None = Field(default=None, ge=1)
    blueprint: Blueprint


class PaperQuestionRead(BaseModel):
    position: int
    section: str
    question_id: int
    question_text: str
    marks: int
    question_type: str
    options: list[str] | None
    correct_answer: str | None


class PaperRead(BaseModel):
    paper_id: int
    total_marks: int
    warnings: list[str]
    questions: list[PaperQuestionRead]
