"""A dependency-free chunker tuned for retrieval of study material."""

from __future__ import annotations

from dataclasses import dataclass
import re

from ..ingestion.cleaning import is_heading_line


DEFAULT_CHUNK_SIZE = 1_600
DEFAULT_CHUNK_OVERLAP = 240


@dataclass(frozen=True, slots=True)
class ChunkDraft:
    """A chunk that is ready to be stored and embedded."""

    index: int
    text: str
    char_start: int
    char_end: int
    heading: str | None = None


@dataclass(frozen=True, slots=True)
class _Section:
    heading: str | None
    body: str
    char_start: int


def split_text(
    text: str,
    *,
    chunk_size: int = DEFAULT_CHUNK_SIZE,
    overlap: int = DEFAULT_CHUNK_OVERLAP,
) -> list[ChunkDraft]:
    """Split text near sentence boundaries and preserve heading context.

    The defaults approximate a 400-token chunk with a 15 percent overlap for
    typical English study material. Chunks retain source character ranges so
    citations can refer back to their origin.
    """

    if chunk_size <= 0:
        raise ValueError("chunk_size must be greater than zero")
    if overlap < 0 or overlap >= chunk_size:
        raise ValueError("overlap must be at least zero and smaller than chunk_size")

    source = text.strip()
    if not source:
        return []

    drafts: list[ChunkDraft] = []
    for section in _sections(source):
        prefix = f"{section.heading}\n\n" if section.heading else ""
        payload_limit = max(chunk_size - len(prefix), 1)
        spans = _sentence_spans(section.body)
        if not spans:
            continue

        cursor = 0
        while cursor < len(spans):
            start_index = cursor
            end_index = cursor
            content_length = 0
            while end_index < len(spans):
                start, end = spans[end_index]
                span_length = end - start
                if end_index > start_index and content_length + span_length > payload_limit:
                    break
                content_length += span_length
                end_index += 1
                if content_length >= payload_limit:
                    break

            source_start = spans[start_index][0]
            source_end = spans[end_index - 1][1]
            body = section.body[source_start:source_end].strip()
            drafts.append(
                ChunkDraft(
                    index=len(drafts),
                    text=f"{prefix}{body}".strip(),
                    char_start=section.char_start + source_start,
                    char_end=section.char_start + source_end,
                    heading=section.heading,
                )
            )

            if end_index >= len(spans):
                break
            cursor = _overlap_cursor(spans, start_index, end_index, overlap)

    return drafts


def _sections(text: str) -> list[_Section]:
    sections: list[_Section] = []
    heading: str | None = None
    body_start = 0
    cursor = 0
    lines = text.splitlines(keepends=True)

    for line in lines:
        stripped = line.strip()
        line_end = cursor + len(line)
        if is_heading_line(stripped):
            body = text[body_start:cursor].strip()
            if body:
                leading_whitespace = len(text[body_start:cursor]) - len(text[body_start:cursor].lstrip())
                sections.append(_Section(heading=heading, body=body, char_start=body_start + leading_whitespace))
            heading = stripped.lstrip("#").strip()
            body_start = line_end
        cursor = line_end

    body = text[body_start:].strip()
    if body:
        leading_whitespace = len(text[body_start:]) - len(text[body_start:].lstrip())
        sections.append(_Section(heading=heading, body=body, char_start=body_start + leading_whitespace))
    if not sections and text.strip():
        sections.append(_Section(heading=None, body=text.strip(), char_start=0))
    return sections


def _sentence_spans(text: str) -> list[tuple[int, int]]:
    boundaries = [0]
    for match in re.finditer(r"(?<=[.!?])(?=\s)|\n{2,}", text):
        boundaries.append(match.end())
    if boundaries[-1] != len(text):
        boundaries.append(len(text))

    spans: list[tuple[int, int]] = []
    for start, end in zip(boundaries, boundaries[1:]):
        while start < end and text[start].isspace():
            start += 1
        while end > start and text[end - 1].isspace():
            end -= 1
        if start < end:
            spans.append((start, end))
    return spans


def _overlap_cursor(spans: list[tuple[int, int]], start: int, end: int, overlap: int) -> int:
    if end - start <= 1 or overlap == 0:
        return end

    overlap_length = 0
    cursor = end
    while cursor > start + 1:
        candidate_start, candidate_end = spans[cursor - 1]
        overlap_length += candidate_end - candidate_start
        if overlap_length >= overlap:
            return cursor - 1
        cursor -= 1
    return end
