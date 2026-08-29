"""PowerPoint extraction for slide text and speaker notes."""

from __future__ import annotations

from pathlib import Path

from ..types import DocumentParsingError, ParsedDocument


def parse_pptx(path: Path) -> ParsedDocument:
    """Extract visible text and accessible speaker notes from every slide."""

    try:
        from pptx import Presentation
    except ImportError as exc:  # pragma: no cover - dependency availability
        raise DocumentParsingError("PPTX support requires python-pptx. Install the backend dependencies.") from exc

    try:
        presentation = Presentation(path)
        pages: list[str] = []
        for slide in presentation.slides:
            fragments = [shape.text.strip() for shape in slide.shapes if getattr(shape, "has_text_frame", False) and shape.text.strip()]
            try:
                notes = slide.notes_slide.notes_text_frame.text.strip()
            except (AttributeError, ValueError):
                notes = ""
            if notes:
                fragments.append(f"Notes: {notes}")
            pages.append("\n".join(fragments))
        return ParsedDocument(pages=pages, page_count=len(pages))
    except Exception as exc:
        raise DocumentParsingError(f"Could not read PPTX '{path.name}'.") from exc
