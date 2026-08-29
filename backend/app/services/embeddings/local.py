"""Local sentence-transformer embedding provider."""

from __future__ import annotations

from collections.abc import Sequence


class EmbeddingUnavailableError(RuntimeError):
    """Raised when the local embedding stack has not been installed."""


def embeddings_available() -> bool:
    """Whether semantic search can run, checked without loading the model."""

    from importlib.util import find_spec

    try:
        return find_spec("sentence_transformers") is not None
    except (ImportError, ValueError):  # pragma: no cover - broken installation
        return False


class LocalEmbeddingProvider:
    """Lazy wrapper around all-MiniLM-L6-v2 for CPU-friendly embeddings."""

    def __init__(self, model_name: str = "sentence-transformers/all-MiniLM-L6-v2") -> None:
        self.model_name = model_name
        self._model: object | None = None

    def embed_texts(self, texts: Sequence[str]) -> list[list[float]]:
        """Embed a batch and return normalized vectors suitable for cosine search."""

        if not texts:
            return []
        model = self._get_model()
        vectors = model.encode(list(texts), normalize_embeddings=True, show_progress_bar=False)
        return [vector.tolist() for vector in vectors]

    def embed_query(self, text: str) -> list[float]:
        """Embed a single retrieval query."""

        vectors = self.embed_texts([text])
        return vectors[0]

    def _get_model(self):
        if self._model is None:
            try:
                from sentence_transformers import SentenceTransformer
            except ImportError as exc:  # pragma: no cover - dependency availability
                raise EmbeddingUnavailableError(
                    "Semantic search requires sentence-transformers. Install the backend dependencies."
                ) from exc
            self._model = SentenceTransformer(self.model_name)
        return self._model
