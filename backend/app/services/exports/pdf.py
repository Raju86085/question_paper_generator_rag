"""PDF export built on ReportLab's Platypus flowables.

Flowables are used rather than raw canvas drawing so that long question text
wraps and paginates instead of being clipped at the page margin.
"""

from pathlib import Path

from app.db.models import Paper
from app.services.exports.layout import PaperLayout, build_layout


def export_pdf(paper: Paper, directory: Path, *, include_answer_key: bool = False) -> Path:
    from reportlab.lib.enums import TA_CENTER
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
    from reportlab.lib.units import mm
    from reportlab.platypus import PageBreak, Paragraph, SimpleDocTemplate, Spacer

    layout: PaperLayout = build_layout(paper, include_answer_key=include_answer_key)
    path = directory / layout.filename("pdf")

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle("PaperTitle", parent=styles["Title"], fontSize=16, spaceAfter=4)
    meta_style = ParagraphStyle("PaperMeta", parent=styles["Normal"], alignment=TA_CENTER, spaceAfter=12)
    section_style = ParagraphStyle(
        "PaperSection", parent=styles["Heading2"], fontSize=12, spaceBefore=12, spaceAfter=6
    )
    question_style = ParagraphStyle("PaperQuestion", parent=styles["Normal"], fontSize=11, leading=15, spaceAfter=4)
    option_style = ParagraphStyle("PaperOption", parent=question_style, leftIndent=18, spaceAfter=2)

    story = [
        Paragraph(layout.title, title_style),
        Paragraph(layout.subtitle, meta_style),
    ]

    for section in layout.sections:
        story.append(Paragraph(_escape(section.title), section_style))
        for item in section.questions:
            story.append(Paragraph(f"<b>{item.number}.</b> {_escape(item.text)} <i>[{item.marks} marks]</i>", question_style))
            for label, option in item.options:
                story.append(Paragraph(f"({label}) {_escape(option)}", option_style))
            story.append(Spacer(1, 4))

    if layout.answer_key:
        story.append(PageBreak())
        story.append(Paragraph("Answer Key", title_style))
        story.append(Paragraph(layout.subtitle, meta_style))
        for number, answer in layout.answer_key:
            story.append(Paragraph(f"<b>{number}.</b> {_escape(answer)}", question_style))

    SimpleDocTemplate(
        str(path),
        pagesize=A4,
        title=layout.title,
        leftMargin=20 * mm,
        rightMargin=20 * mm,
        topMargin=18 * mm,
        bottomMargin=18 * mm,
    ).build(story)
    return path


def _escape(value: str) -> str:
    """Escape the markup characters Platypus would otherwise try to parse."""

    return value.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
