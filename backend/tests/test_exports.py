"""Export tests: long questions must survive intact, and answer keys must be optional."""

import pymupdf
import pytest
from fastapi.testclient import TestClient

from app.db.models import Paper, PaperQuestion, Question, QuestionStatus


LONG_QUESTION = (
    "Explain in detail how the Round Robin scheduling algorithm allocates processor time between "
    "competing processes, describing the role of the time quantum, the cost of context switching, "
    "and the effect that an unusually large or unusually small quantum has on average waiting time."
)


@pytest.fixture()
def paper(db_session) -> Paper:
    questions = [
        Question(
            question_text=LONG_QUESTION,
            question_type="long_answer",
            marks=10,
            difficulty="hard",
            bloom_level="analyze",
            source_chunk_ids=[1],
            correct_answer="A structured answer covering quantum size, context-switch cost, and waiting time.",
            status=QuestionStatus.APPROVED,
        ),
        Question(
            question_text="Which statement about Round Robin scheduling is correct?",
            question_type="mcq",
            options=["It is preemptive.", "It is non-preemptive.", "It has no quantum.", "It is FIFO."],
            correct_answer="A",
            marks=2,
            difficulty="easy",
            bloom_level="remember",
            source_chunk_ids=[1],
            status=QuestionStatus.APPROVED,
        ),
    ]
    db_session.add_all(questions)
    db_session.flush()

    paper = Paper(blueprint={"total_marks": 12}, total_marks=12)
    db_session.add(paper)
    db_session.flush()
    for position, question in enumerate(questions, start=1):
        db_session.add(
            PaperQuestion(
                paper_id=paper.id,
                question_id=question.id,
                position=position,
                section=question.question_type,
            )
        )
    db_session.commit()
    db_session.refresh(paper)
    return paper


def _pdf_text(path) -> str:
    with pymupdf.open(path) as document:
        return "\n".join(page.get_text() for page in document)


def test_pdf_export_does_not_truncate_long_questions(paper, tmp_path) -> None:
    from app.services.exports import export_pdf

    text = _pdf_text(export_pdf(paper, tmp_path))

    # The whole sentence must survive, including its final clause.
    assert "effect that an unusually large or unusually small quantum has on average waiting time" in " ".join(text.split())


def test_pdf_export_omits_the_answer_key_by_default(paper, tmp_path) -> None:
    from app.services.exports import export_pdf

    text = _pdf_text(export_pdf(paper, tmp_path))

    assert "Answer Key" not in text
    assert "It is preemptive." in text, "options still belong on the question paper"


def test_pdf_answer_key_expands_the_mcq_letter(paper, tmp_path) -> None:
    from app.services.exports import export_pdf

    path = export_pdf(paper, tmp_path, include_answer_key=True)
    text = " ".join(_pdf_text(path).split())

    assert path.name == "paper-1-with-answers.pdf"
    assert "Answer Key" in text
    assert "A — It is preemptive." in text


def test_docx_export_carries_sections_and_answer_key(paper, tmp_path) -> None:
    from docx import Document

    from app.services.exports import export_docx

    path = export_docx(paper, tmp_path, include_answer_key=True)
    text = "\n".join(paragraph.text for paragraph in Document(path).paragraphs)

    assert "Section A" in text and "Section B" in text
    assert LONG_QUESTION in text
    assert "Answer Key" in text


def test_export_endpoint_accepts_the_answer_key_flag(client: TestClient, paper) -> None:
    plain = client.get(f"/api/papers/{paper.id}/export?format=pdf")
    keyed = client.get(f"/api/papers/{paper.id}/export?format=pdf&include_answer_key=true")

    assert plain.status_code == 200 and plain.content.startswith(b"%PDF")
    assert keyed.status_code == 200 and keyed.content.startswith(b"%PDF")
    assert len(keyed.content) > len(plain.content), "the answer key adds a page"
