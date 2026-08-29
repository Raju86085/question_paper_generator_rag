from app.services.ingestion.cleaning import clean_pages


def test_clean_pages_removes_repeated_headers_and_page_numbers() -> None:
    pages = [
        "Physics 101\n1\nFORCE AND MOTION\nForce changes an object's motion.",
        "Physics 101\n2\nFORCE AND MOTION\nMass measures inertia.",
        "Physics 101\n3\nFORCE AND MOTION\nAcceleration is change in velocity.",
    ]

    cleaned = clean_pages(pages)

    assert "Physics 101" not in cleaned
    assert "\n1\n" not in cleaned
    assert "Force changes an object's motion." in cleaned
