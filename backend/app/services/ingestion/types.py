"""Shared types for document extraction."""

from __future__ import annotations

from dataclasses import dataclass, field


class DocumentParsingError(RuntimeError):
    """Raised when a supported document cannot be converted to text."""


class UnsupportedDocumentError(ValueError):
    """Raised when an unsupported file type is supplied."""


@dataclass(slots=True)
class ParsedDocument:
    """Text extracted from a source document before cleaning."""

    pages: list[str]
    page_count: int
    warnings: list[str] = field(default_factory=list)

    @property
    def raw_text(self) -> str:
        return "\n\n".join(page for page in self.pages if page.strip())
