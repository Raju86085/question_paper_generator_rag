"""PDF text extraction with an optional OCR fallback for scanned pages."""

from __future__ import annotations

from pathlib import Path

from ..types import DocumentParsingError, ParsedDocument


def parse_pdf(path: Path) -> ParsedDocument:
    """Extract each PDF page with PyMuPDF, using OCR only when needed."""

    try:
        import fitz
    except ImportError as exc:  # pragma: no cover - dependency availability
        raise DocumentParsingError("PDF support requires PyMuPDF. Install the backend dependencies.") from exc

    pages: list[str] = []
    warnings: list[str] = []
    try:
        with fitz.open(path) as document:
            for page_number, page in enumerate(document, start=1):
                text = page.get_text("text").strip()
                if not text:
                    try:
                        from .ocr import ocr_pdf_page

                        text = ocr_pdf_page(path, page_number - 1).strip()
                    except DocumentParsingError as exc:
                        warnings.append(f"Page {page_number}: {exc}")
                pages.append(text)
            return ParsedDocument(pages=pages, page_count=len(document), warnings=warnings)
    except DocumentParsingError:
        raise
    except Exception as exc:
        raise DocumentParsingError(f"Could not read PDF '{path.name}'.") from exc
