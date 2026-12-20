"""Render the project manual Markdown file to a styled PDF."""

from __future__ import annotations

import re
from html import escape
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    ListFlowable,
    ListItem,
    Paragraph,
    Preformatted,
    SimpleDocTemplate,
    Spacer,
)

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "project_documentation.md"
OUTPUT = ROOT / "project_documentation.pdf"


def inline_markup(text: str) -> str:
    escaped = escape(text)
    escaped = re.sub(r"`([^`]+)`", r'<font name="Courier">\1</font>', escaped)
    escaped = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", escaped)
    return re.sub(r"\*(.+?)\*", r"<i>\1</i>", escaped)


def make_styles():
    styles = getSampleStyleSheet()
    styles.add(
        ParagraphStyle(
            "ManualTitle",
            parent=styles["Title"],
            fontName="Helvetica-Bold",
            fontSize=23,
            leading=28,
            textColor=colors.HexColor("#4c1d95"),
            alignment=TA_CENTER,
            spaceAfter=12,
        )
    )
    styles.add(
        ParagraphStyle(
            "ManualH2",
            parent=styles["Heading2"],
            fontName="Helvetica-Bold",
            fontSize=15,
            leading=19,
            textColor=colors.HexColor("#5b21b6"),
            spaceBefore=13,
            spaceAfter=7,
            keepWithNext=True,
        )
    )
    styles.add(
        ParagraphStyle(
            "ManualH3",
            parent=styles["Heading3"],
            fontName="Helvetica-Bold",
            fontSize=11,
            leading=14,
            textColor=colors.HexColor("#0e7490"),
            spaceBefore=9,
            spaceAfter=5,
            keepWithNext=True,
        )
    )
    styles.add(
        ParagraphStyle(
            "ManualBody",
            parent=styles["BodyText"],
            fontName="Helvetica",
            fontSize=9.2,
            leading=13,
            spaceAfter=6,
        )
    )
    styles.add(
        ParagraphStyle(
            "ManualCode",
            fontName="Courier",
            fontSize=7.2,
            leading=9.2,
            textColor=colors.HexColor("#172554"),
            backColor=colors.HexColor("#f1f5f9"),
            borderColor=colors.HexColor("#c4b5fd"),
            borderWidth=0.5,
            borderPadding=6,
            spaceBefore=4,
            spaceAfter=8,
        )
    )
    return styles


def markdown_story(source: str, styles) -> list:
    story = []
    paragraph_lines: list[str] = []
    list_items: list[str] = []
    list_type: str | None = None
    code_lines: list[str] = []
    in_code = False

    def flush_paragraph() -> None:
        if paragraph_lines:
            text = " ".join(line.strip() for line in paragraph_lines)
            story.append(Paragraph(inline_markup(text), styles["ManualBody"]))
            paragraph_lines.clear()

    def flush_list() -> None:
        if list_items:
            items = [
                ListItem(Paragraph(inline_markup(item), styles["ManualBody"]), leftIndent=10)
                for item in list_items
            ]
            story.append(
                ListFlowable(
                    items,
                    bulletType="1" if list_type == "number" else "bullet",
                    bulletColor=colors.HexColor("#6d28d9"),
                    bulletFontName="Helvetica",
                    bulletFontSize=8,
                    leftIndent=18,
                    bulletIndent=4,
                    spaceAfter=6,
                )
            )
            list_items.clear()

    for line in source.splitlines():
        if line.startswith("```"):
            flush_paragraph()
            flush_list()
            if in_code:
                story.append(Preformatted("\n".join(code_lines), styles["ManualCode"], maxLineLength=105))
                code_lines.clear()
            in_code = not in_code
            continue

        if in_code:
            code_lines.append(line)
            continue

        heading = re.match(r"^(#{1,3})\s+(.+)$", line)
        if heading:
            flush_paragraph()
            flush_list()
            level = len(heading.group(1))
            style = "ManualTitle" if level == 1 else f"ManualH{level}"
            story.append(Paragraph(inline_markup(heading.group(2)), styles[style]))
            continue

        bullet = re.match(r"^\s*[-*]\s+(.+)$", line)
        ordered = re.match(r"^\s*\d+\.\s+(.+)$", line)
        if bullet or ordered:
            flush_paragraph()
            next_type = "bullet" if bullet else "number"
            if list_items and list_type != next_type:
                flush_list()
            list_type = next_type
            list_items.append((bullet or ordered).group(1))
            continue

        if not line.strip():
            flush_paragraph()
            flush_list()
            continue

        if line.strip() == "---":
            flush_paragraph()
            flush_list()
            story.append(Spacer(1, 5))
            continue

        paragraph_lines.append(line)

    flush_paragraph()
    flush_list()
    if code_lines:
        story.append(Preformatted("\n".join(code_lines), styles["ManualCode"], maxLineLength=105))
    return story


def add_page_number(canvas, document) -> None:
    canvas.saveState()
    width, _ = A4
    canvas.setStrokeColor(colors.HexColor("#ddd6fe"))
    canvas.line(18 * mm, 14 * mm, width - 18 * mm, 14 * mm)
    canvas.setFont("Helvetica", 8)
    canvas.setFillColor(colors.HexColor("#64748b"))
    canvas.drawString(18 * mm, 9 * mm, "RAG-Based Question Paper Generator | Project Manual")
    canvas.drawRightString(width - 18 * mm, 9 * mm, f"Page {document.page}")
    canvas.restoreState()


def main() -> None:
    markdown = SOURCE.read_text(encoding="utf-8")
    document = SimpleDocTemplate(
        str(OUTPUT),
        pagesize=A4,
        rightMargin=18 * mm,
        leftMargin=18 * mm,
        topMargin=18 * mm,
        bottomMargin=20 * mm,
        title="RAG-Based Question Paper Generator - Complete Project Manual",
        author="Project Documentation",
    )
    document.build(
        markdown_story(markdown, make_styles()),
        onFirstPage=add_page_number,
        onLaterPages=add_page_number,
    )
    print(f"Created {OUTPUT}")


if __name__ == "__main__":
    main()
