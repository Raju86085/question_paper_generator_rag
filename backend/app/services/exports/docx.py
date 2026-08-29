from pathlib import Path

from app.db.models import Paper


def export_docx(paper: Paper, directory: Path) -> Path:
    from docx import Document

    path = directory / f"paper-{paper.id}.docx"
    document = Document()
    document.add_heading("Question Paper", level=1)
    document.add_paragraph(f"Total marks: {paper.total_marks}")
    for position, link in enumerate(sorted(paper.questions, key=lambda item: item.position), start=1):
        document.add_paragraph(f"{position}. [{link.question.marks} marks] {link.question.question_text}")
        for index, option in enumerate(link.question.options or []):
            document.add_paragraph(f"{chr(65 + index)}. {option}", style="List Bullet")
    document.save(path)
    return path
