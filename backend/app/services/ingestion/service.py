"""Validated upload storage and document extraction orchestration."""

from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path
from typing import BinaryIO, Protocol

from .cleaning import clean_pages
from .parsers.base import parse_document
from .types import DocumentParsingError, UnsupportedDocumentError


MAX_UPLOAD_BYTES = 25 * 1024 * 1024
SUPPORTED_EXTENSIONS = {".pdf", ".docx", ".pptx"}


class UploadValidationError(ValueError):
    """Raised when an incoming file fails upload validation."""


class UploadFileLike(Protocol):
    filename: str | None
    file: BinaryIO


@dataclass(slots=True)
class ExtractedContent:
    """Clean content ready for chunking and persistence."""

    raw_text: str
    page_count: int
    warnings: list[str] = field(default_factory=list)


def validate_upload(filename: str | None, content_length: int | None = None) -> str:
    """Validate the supplied filename and declared file size."""

    if not filename:
        raise UploadValidationError("A file is required.")
    if Path(filename).name != filename:
        raise UploadValidationError("The uploaded filename is invalid.")

    extension = Path(filename).suffix.casefold()
    if extension not in SUPPORTED_EXTENSIONS:
        allowed = ", ".join(sorted(SUPPORTED_EXTENSIONS))
        raise UploadValidationError(f"Unsupported file type. Allowed types: {allowed}.")
    if content_length is not None and content_length > MAX_UPLOAD_BYTES:
        raise UploadValidationError("The file is larger than the 25 MB limit.")
    return extension


def save_upload(upload: UploadFileLike, destination_directory: Path, document_id: int | str) -> Path:
    """Store a validated upload with a generated filename and enforce its size."""

    extension = validate_upload(upload.filename)
    destination_directory.mkdir(parents=True, exist_ok=True)
    destination = (destination_directory / f"{document_id}{extension}").resolve()
    expected_parent = destination_directory.resolve()
    if destination.parent != expected_parent:
        raise UploadValidationError("The upload destination is invalid.")

    bytes_written = 0
    try:
        with destination.open("wb") as output:
            while block := upload.file.read(1024 * 1024):
                bytes_written += len(block)
                if bytes_written > MAX_UPLOAD_BYTES:
                    raise UploadValidationError("The file is larger than the 25 MB limit.")
                output.write(block)
    except Exception:
        destination.unlink(missing_ok=True)
        raise
    finally:
        upload.file.seek(0)

    return destination


def extract_document(path: Path) -> ExtractedContent:
    """Parse a stored source document and return cleaned text and metadata."""

    if not path.exists() or not path.is_file():
        raise DocumentParsingError("The uploaded file could not be found.")
    validate_upload(path.name, path.stat().st_size)
    parsed = parse_document(path)
    cleaned_text = clean_pages(parsed.pages)
    if not cleaned_text:
        raise DocumentParsingError("No readable text was found in the uploaded document.")
    return ExtractedContent(raw_text=cleaned_text, page_count=parsed.page_count, warnings=parsed.warnings)
