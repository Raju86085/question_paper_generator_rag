"""The offline generator must respect Bloom level and difficulty, not just record them."""

from app.schemas.generation import GenerationRequest
from app.services.generation import GenerationContext
from app.services.generation.template_provider import generate_with_template


CONTEXTS = [
    GenerationContext(
        chunk_id=7,
        text="CPU SCHEDULING\n\nRound Robin assigns each process a fixed time quantum. It is preemptive.",
    )
]


def _request(**overrides) -> GenerationRequest:
    payload = {
        "unit": "Unit 1",
        "topic": "scheduling",
        "question_type": "short_answer",
        "difficulty": "medium",
        "bloom_level": "understand",
        "marks": 5,
        "count": 1,
    }
    payload.update(overrides)
    return GenerationRequest(**payload)


def test_each_bloom_level_produces_a_distinct_question() -> None:
    levels = ["remember", "understand", "apply", "analyze", "evaluate", "create"]

    texts = {
        level: generate_with_template(_request(bloom_level=level), CONTEXTS)[0].question_text
        for level in levels
    }

    assert len(set(texts.values())) == len(levels), "Bloom level must change the question wording"
    assert texts["remember"].startswith("State")
    assert texts["understand"].startswith("Explain")
    assert texts["evaluate"].startswith("Evaluate")


def test_difficulty_changes_the_instruction() -> None:
    easy = generate_with_template(_request(difficulty="easy"), CONTEXTS)[0].question_text
    hard = generate_with_template(_request(difficulty="hard"), CONTEXTS)[0].question_text

    assert easy.endswith("Answer briefly.")
    assert hard.endswith("Support your answer with reasoning throughout.")


def test_heading_is_not_repeated_inside_the_question() -> None:
    question = generate_with_template(_request(), CONTEXTS)[0]

    assert "CPU SCHEDULING\n" not in question.question_text
    assert question.correct_answer, "a model answer is needed for the answer key"


def test_long_answer_asks_for_a_structured_essay() -> None:
    question = generate_with_template(_request(question_type="long_answer"), CONTEXTS)[0]

    assert "structured essay" in question.question_text


def test_mcq_keeps_the_grounded_statement_as_the_correct_option() -> None:
    question = generate_with_template(_request(question_type="mcq"), CONTEXTS)[0]

    assert question.correct_answer == "A"
    assert len(question.options) == 4
    assert "Round Robin" in question.options[0]


MULTI_SENTENCE = [
    GenerationContext(
        chunk_id=9,
        text=(
            "CPU SCHEDULING\n\nFirst Come First Served executes processes in arrival order. "
            "Round Robin assigns each process a fixed time quantum. "
            "Shortest Job First minimises the average waiting time of the batch."
        ),
    )
]


def test_one_chunk_can_yield_several_distinct_questions() -> None:
    questions = generate_with_template(_request(count=3), MULTI_SENTENCE)

    texts = [question.question_text for question in questions]
    assert len(set(texts)) == 3, "each question must build on a different sentence"


def test_sentences_wrap_around_when_the_chunk_runs_out() -> None:
    questions = generate_with_template(_request(count=5), MULTI_SENTENCE)

    assert len(questions) == 5
    assert len(set(question.question_text for question in questions)) == 3
