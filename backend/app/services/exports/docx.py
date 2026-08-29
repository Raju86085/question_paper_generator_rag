"""DOCX export sharing the section layout used by the PDF export."""

from pathlib import Path

from app.db.models import Paper
from app.services.exports.layout import PaperLayout, build_layout


def export_docx(paper: Paper, directory: Path, *, include_answer_key: bool = False) -> Path:
    from docx import Document

    layout: PaperLayout = build_layout(paper, include_answer_key=include_answer_key)
    path = directory / layout.filename("docx")

    document = Document()
    document.add_heading(layout.title, level=0)
    document.add_paragraph(layout.subtitle)

    for section in layout.sections:
        document.add_heading(section.title, level=1)
        for item in section.questions:
            document.add_paragraph(f"{item.number}. {item.text}  [{item.marks} marks]")
            for label, option in item.options:
                document.add_paragraph(f"({label}) {option}", style="List Bullet")

    if layout.answer_key:
        document.add_page_break()
        document.add_heading("Answer Key", level=0)
        document.add_paragraph(layout.subtitle)
        for number, answer in layout.answer_key:
            document.add_paragraph(f"{number}. {answer}")

    document.save(path)
    return path
