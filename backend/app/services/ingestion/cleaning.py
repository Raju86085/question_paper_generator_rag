"""Conservative cleanup for text extracted from study material."""

from __future__ import annotations

from collections import Counter
import re
import unicodedata
from collections.abc import Iterable


_PAGE_NUMBER = re.compile(r"^\s*(?:page\s*)?\d+(?:\s*(?:/|of)\s*\d+)?\s*$", re.IGNORECASE)
_NUMBERED_HEADING = re.compile(r"^(?:\d+(?:\.\d+)*|[A-Z])[.)]\s+\S+")


def clean_pages(pages: Iterable[str]) -> str:
    """Clean extracted pages while retaining headings and paragraph boundaries.

    Repeated short strings found only in page margins are treated as headers or
    footers. This keeps the operation conservative for short notes and slides.
    """

    source_pages = [_normalise_newlines(page) for page in pages]
    repeated_margins = _find_repeated_margins(source_pages)
    cleaned_pages: list[str] = []

    for page in source_pages:
        lines = page.split("\n")
        kept_lines: list[str] = []
        line_count = len(lines)

        for index, line in enumerate(lines):
            stripped = re.sub(r"[ \t]+", " ", line).strip()
            margin_key = _margin_key(stripped)
            is_margin = index < 3 or index >= max(line_count - 3, 0)

            if not stripped or _PAGE_NUMBER.fullmatch(stripped):
                kept_lines.append("")
            elif is_margin and margin_key in repeated_margins:
                continue
            else:
                kept_lines.append(stripped)

        page_text = _merge_wrapped_lines(kept_lines)
        if page_text:
            cleaned_pages.append(page_text)

    text = "\n\n".join(cleaned_pages)
    text = re.sub(r"[ \t]+\n", "\n", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def clean_text(raw_text: str) -> str:
    """Clean a single stream of text when per-page boundaries are unavailable."""

    return clean_pages([raw_text])


def is_heading_line(line: str) -> bool:
    """Return whether a line likely provides useful section context."""

    candidate = line.strip()
    if not candidate or len(candidate) > 120 or candidate.endswith((".", "?", "!")):
        return False
    if candidate.startswith("#") or _NUMBERED_HEADING.match(candidate):
        return True
    words = candidate.split()
    return len(words) <= 12 and any(character.isalpha() for character in candidate) and candidate.isupper()


def _normalise_newlines(value: str) -> str:
    value = unicodedata.normalize("NFKC", value or "")
    return value.replace("\r\n", "\n").replace("\r", "\n")


def _find_repeated_margins(pages: list[str]) -> set[str]:
    if len(pages) < 3:
        return set()

    occurrences: Counter[str] = Counter()
    for page in pages:
        non_empty = [line.strip() for line in page.split("\n") if line.strip()]
        for line in [*non_empty[:3], *non_empty[-3:]]:
            key = _margin_key(line)
            if 3 <= len(key) <= 120:
                occurrences[key] += 1

    minimum_repetitions = 3 if len(pages) >= 4 else 2
    return {key for key, count in occurrences.items() if count >= minimum_repetitions}


def _margin_key(value: str) -> str:
    return re.sub(r"\s+", " ", value).strip().casefold()


def _merge_wrapped_lines(lines: list[str]) -> str:
    output: list[str] = []
    paragraph: list[str] = []

    def flush_paragraph() -> None:
        if not paragraph:
            return
        merged = paragraph[0]
        for next_line in paragraph[1:]:
            if merged.endswith("-") and next_line[:1].islower():
                merged = f"{merged[:-1]}{next_line}"
            else:
                merged = f"{merged} {next_line}"
        output.append(re.sub(r"\s+", " ", merged).strip())
        paragraph.clear()

    for line in lines:
        if not line:
            flush_paragraph()
            if output and output[-1] != "":
                output.append("")
        elif is_heading_line(line) or line.startswith(("- ", "* ", "• ")):
            flush_paragraph()
            output.append(line)
        else:
            paragraph.append(line)

    flush_paragraph()
    return "\n".join(output).strip()
