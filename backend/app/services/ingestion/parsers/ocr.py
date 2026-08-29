"""Tesseract OCR support for image-only PDF pages."""

from __future__ import annotations

from pathlib import Path

from ..types import DocumentParsingError


def ocr_pdf_page(path: Path, page_index: int) -> str:
    """Render one PDF page with PyMuPDF and send it to local Tesseract."""

    try:
        import fitz
        from PIL import Image
        import pytesseract
    except ImportError as exc:  # pragma: no cover - dependency availability
        raise DocumentParsingError("OCR is unavailable because Pillow or pytesseract is not installed.") from exc

    try:
        with fitz.open(path) as document:
            page = document.load_page(page_index)
            pixmap = page.get_pixmap(matrix=fitz.Matrix(2, 2), alpha=False)
        image = Image.frombytes("RGB", [pixmap.width, pixmap.height], pixmap.samples)
        return pytesseract.image_to_string(image)
    except Exception as exc:
        raise DocumentParsingError("OCR could not read this scanned page. Ensure Tesseract is installed and on PATH.") from exc
