"""Embedding providers used by indexing and retrieval."""

from .local import EmbeddingUnavailableError, LocalEmbeddingProvider, embeddings_available

__all__ = ["EmbeddingUnavailableError", "LocalEmbeddingProvider", "embeddings_available"]
