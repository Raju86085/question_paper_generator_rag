"""Select a parser based on a validated document extension."""

from __future__ import annotations

from pathlib import Path

from ..types import ParsedDocument, UnsupportedDocumentError


def parse_document(path: Path) -> ParsedDocument:
    """Extract text from a PDF, DOCX, or PPTX file."""

    suffix = path.suffix.casefold()
    if suffix == ".pdf":
        from .pdf import parse_pdf

        return parse_pdf(path)
    if suffix == ".docx":
        from .docx import parse_docx

        return parse_docx(path)
    if suffix == ".pptx":
        from .pptx import parse_pptx

        return parse_pptx(path)
    raise UnsupportedDocumentError(f"Unsupported document type: {suffix or 'no extension'}")
