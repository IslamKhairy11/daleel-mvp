"""
Embedding Module
Responsible ONLY for text → vectors
Uses sentence-transformers with all-MiniLM-L6-v2
Stateless functions
"""
import numpy as np
from typing import List, Optional, Union
from functools import lru_cache


class EmbeddingModel:
    """Singleton wrapper for sentence-transformers model"""
    _instance: Optional["EmbeddingModel"] = None
    _model = None
    
    MODEL_NAME = "all-MiniLM-L6-v2"
    EMBEDDING_DIM = 384
    
    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance
    
    def _load_model(self):
        if self._model is None:
            try:
                from sentence_transformers import SentenceTransformer
                self._model = SentenceTransformer(self.MODEL_NAME)
                print(f"[Embeddings] Loaded model: {self.MODEL_NAME}")
            except ImportError:
                print("[Embeddings] Warning: sentence-transformers not installed")
                print("[Embeddings] Run: pip install sentence-transformers")
                raise ImportError("sentence-transformers required")
        return self._model
    
    def encode(self, texts: Union[str, List[str]], normalize: bool = True) -> np.ndarray:
        model = self._load_model()
        if isinstance(texts, str):
            texts = [texts]
        
        embeddings = model.encode(
            texts,
            normalize_embeddings=normalize,
            show_progress_bar=False,
        )
        return np.array(embeddings)
    
    def get_dimension(self) -> int:
        return self.EMBEDDING_DIM


_embedder: Optional[EmbeddingModel] = None


def _get_embedder() -> EmbeddingModel:
    global _embedder
    if _embedder is None:
        _embedder = EmbeddingModel()
    return _embedder


def get_embedding(text: str, normalize: bool = True) -> np.ndarray:
    """
    Generate embedding for a single text.
    
    Args:
        text: Input text to embed
        normalize: Whether to L2-normalize the embedding
        
    Returns:
        numpy array of shape (384,)
    """
    if not text or not text.strip():
        return np.zeros(EmbeddingModel.EMBEDDING_DIM)
    
    embedder = _get_embedder()
    embedding = embedder.encode(text, normalize=normalize)
    return embedding[0] if embedding.ndim > 1 else embedding


def get_embeddings_batch(texts: List[str], normalize: bool = True) -> np.ndarray:
    """
    Generate embeddings for multiple texts.
    
    Args:
        texts: List of input texts to embed
        normalize: Whether to L2-normalize the embeddings
        
    Returns:
        numpy array of shape (len(texts), 384)
    """
    if not texts:
        return np.array([])
    
    processed_texts = []
    empty_indices = []
    
    for i, text in enumerate(texts):
        if text and text.strip():
            processed_texts.append(text)
        else:
            empty_indices.append(i)
    
    if not processed_texts:
        return np.zeros((len(texts), EmbeddingModel.EMBEDDING_DIM))
    
    embedder = _get_embedder()
    embeddings = embedder.encode(processed_texts, normalize=normalize)
    
    if empty_indices:
        result = np.zeros((len(texts), EmbeddingModel.EMBEDDING_DIM))
        non_empty_idx = 0
        for i in range(len(texts)):
            if i not in empty_indices:
                result[i] = embeddings[non_empty_idx]
                non_empty_idx += 1
        return result
    
    return embeddings


def compute_similarity(embedding1: np.ndarray, embedding2: np.ndarray) -> float:
    """
    Compute cosine similarity between two embeddings.
    Assumes embeddings are already L2-normalized.
    
    Args:
        embedding1: First embedding vector
        embedding2: Second embedding vector
        
    Returns:
        Cosine similarity score between -1 and 1
    """
    if embedding1.size == 0 or embedding2.size == 0:
        return 0.0
    
    embedding1 = embedding1.flatten()
    embedding2 = embedding2.flatten()
    
    if embedding1.shape != embedding2.shape:
        return 0.0
    
    norm1 = np.linalg.norm(embedding1)
    norm2 = np.linalg.norm(embedding2)
    
    if norm1 == 0 or norm2 == 0:
        return 0.0
    
    similarity = np.dot(embedding1, embedding2) / (norm1 * norm2)
    return float(np.clip(similarity, -1.0, 1.0))
