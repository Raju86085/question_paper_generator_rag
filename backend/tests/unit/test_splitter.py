from app.services.chunking.splitter import split_text


def test_splitter_keeps_heading_and_uses_sentence_boundaries() -> None:
    text = "NEWTON'S LAWS\n\nForce causes acceleration. Mass resists acceleration. Every action has a reaction."

    chunks = split_text(text, chunk_size=70, overlap=15)

    assert len(chunks) >= 2
    assert all(chunk.heading == "NEWTON'S LAWS" for chunk in chunks)
    assert all(chunk.text.startswith("NEWTON'S LAWS") for chunk in chunks)
    assert all(chunk.text.rstrip().endswith(".") for chunk in chunks)
