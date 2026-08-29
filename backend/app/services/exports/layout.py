"""Shared structure for exported papers.

PDF and DOCX exports must present the same paper, so section grouping,
numbering, and the answer key are decided once here.
"""

from __future__ import annotations

from dataclasses import dataclass
from itertools import count

from app.db.models import Paper


SECTION_LABELS: dict[str, str] = {
    "mcq": "Multiple Choice Questions",
    "short_answer": "Short Answer Questions",
    "long_answer": "Long Answer Questions",
    "numerical": "Numerical Problems",
}

_OPTION_LABELS = ("A", "B", "C", "D", "E", "F")


@dataclass(frozen=True, slots=True)
class LayoutQuestion:
    number: int
    text: str
    marks: int
    options: list[tuple[str, str]]


@dataclass(frozen=True, slots=True)
class LayoutSection:
    title: str
    questions: list[LayoutQuestion]


@dataclass(frozen=True, slots=True)
class PaperLayout:
    paper_id: int
    title: str
    subtitle: str
    sections: list[LayoutSection]
    answer_key: list[tuple[int, str]]

    def filename(self, extension: str) -> str:
        suffix = "-with-answers" if self.answer_key else ""
        return f"paper-{self.paper_id}{suffix}.{extension}"


def build_layout(paper: Paper, *, include_answer_key: bool = False) -> PaperLayout:
    """Group a paper's questions into lettered sections with continuous numbering."""

    ordered = sorted(paper.questions, key=lambda item: item.position)
    numbering = count(1)
    sections: list[LayoutSection] = []
    answer_key: list[tuple[int, str]] = []

    for section_index, (section_key, links) in enumerate(_group_by_section(ordered)):
        questions: list[LayoutQuestion] = []
        for link in links:
            number = next(numbering)
            options = [
                (_OPTION_LABELS[index], option)
                for index, option in enumerate(link.question.options or [])
                if index < len(_OPTION_LABELS)
            ]
            questions.append(
                LayoutQuestion(
                    number=number,
                    text=link.question.question_text,
                    marks=link.question.marks,
                    options=options,
                )
            )
            if include_answer_key:
                answer_key.append((number, _answer_for(link.question, options)))

        label = SECTION_LABELS.get(section_key, section_key.replace("_", " ").title())
        letter = chr(ord("A") + section_index)
        marks = sum(item.marks for item in questions)
        sections.append(
            LayoutSection(title=f"Section {letter} — {label} ({marks} marks)", questions=questions)
        )

    return PaperLayout(
        paper_id=paper.id,
        title="Question Paper",
        subtitle=f"Total marks: {paper.total_marks}",
        sections=sections,
        answer_key=answer_key,
    )


def _group_by_section(links) -> list[tuple[str, list]]:
    """Group consecutive questions of the same type, preserving paper order."""

    grouped: list[tuple[str, list]] = []
    for link in links:
        key = link.section or link.question.question_type
        if grouped and grouped[-1][0] == key:
            grouped[-1][1].append(link)
        else:
            grouped.append((key, [link]))
    return grouped


def _answer_for(question, options: list[tuple[str, str]]) -> str:
    """Render the stored answer, expanding an MCQ letter into the option text."""

    answer = (question.correct_answer or "").strip()
    if not answer:
        return "Not recorded — approve a question with a model answer to populate this entry."
    if options:
        for label, option in options:
            if label == answer.rstrip(".)").upper():
                return f"{label} — {option}"
    return answer
