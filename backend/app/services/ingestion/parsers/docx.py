"""DOCX extraction for paragraphs and tables."""

from __future__ import annotations

from pathlib import Path

from ..types import DocumentParsingError, ParsedDocument


def parse_docx(path: Path) -> ParsedDocument:
    """Extract paragraphs and table cells from a Word document."""

    try:
        from docx import Document
    except ImportError as exc:  # pragma: no cover - dependency availability
        raise DocumentParsingError("DOCX support requires python-docx. Install the backend dependencies.") from exc

    try:
        document = Document(path)
        parts = [paragraph.text.strip() for paragraph in document.paragraphs if paragraph.text.strip()]
        for table in document.tables:
            for row in table.rows:
                cells = [cell.text.strip() for cell in row.cells if cell.text.strip()]
                if cells:
                    parts.append(" | ".join(cells))
        return ParsedDocument(pages=["\n".join(parts)], page_count=1)
    except Exception as exc:
        raise DocumentParsingError(f"Could not read DOCX '{path.name}'.") from exc
