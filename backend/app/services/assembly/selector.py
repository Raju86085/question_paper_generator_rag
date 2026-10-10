from collections import defaultdict

from app.db.models import Question
from app.schemas.paper import Blueprint


def select_questions(questions: list[Question], blueprint: Blueprint) -> tuple[list[Question], list[str]]:
    selected: list[Question] = []
    warnings: list[str] = []
    used: set[int] = set()
    type_counts = defaultdict(int)
    unit_marks = defaultdict(int)

    for question in sorted(questions, key=lambda item: (item.marks, item.id)):
        requested_count = blueprint.type_mix.get(question.question_type)
        if blueprint.type_mix and requested_count is None:
            # A type the blueprint does not ask for must not pad the paper.
            continue
        if requested_count is not None and type_counts[question.question_type] >= requested_count:
            continue
        unit_target = blueprint.unit_weightage.get(question.unit or "")
        if blueprint.unit_weightage and unit_target is None:
            continue
        if unit_target is not None and unit_marks[question.unit or ""] + question.marks > unit_target:
            continue
        if sum(item.marks for item in selected) + question.marks > blueprint.total_marks:
            continue
        if question.id in used:
            continue
        selected.append(question)
        used.add(question.id)
        type_counts[question.question_type] += 1
        unit_marks[question.unit or ""] += question.marks
        if sum(item.marks for item in selected) == blueprint.total_marks:
            break

    actual_marks = sum(item.marks for item in selected)
    if actual_marks != blueprint.total_marks:
        warnings.append(f"Could not reach {blueprint.total_marks} marks; selected {actual_marks}.")
    for question_type, count in blueprint.type_mix.items():
        if type_counts[question_type] < count:
            warnings.append(f"Shortfall for {question_type}: requested {count}, selected {type_counts[question_type]}.")
    return selected, warnings
