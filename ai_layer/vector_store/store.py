"""
Vector Store Module
Stores embeddings using FAISS
Local persistence to disk
"""
import os
import json
import numpy as np
from typing import List, Dict, Optional, Tuple, Any
from pathlib import Path

try:
    import faiss
    FAISS_AVAILABLE = True
except ImportError:
    FAISS_AVAILABLE = False
    print("[VectorStore] Warning: FAISS not installed. Run: pip install faiss-cpu")


class VectorStore:
    """
    FAISS-based vector store with local persistence.
    Uses Inner Product (IP) index for cosine similarity with normalized vectors.
    """
    
    def __init__(
        self,
        dimension: int = 384,
        store_path: str = "ai_layer/data",
        index_name: str = "default",
    ):
        self.dimension = dimension
        self.store_path = Path(store_path)
        self.index_name = index_name
        self.index_file = self.store_path / f"{index_name}.index"
        self.metadata_file = self.store_path / f"{index_name}_metadata.json"
        
        self.store_path.mkdir(parents=True, exist_ok=True)
        
        self.index: Optional[Any] = None
        self.id_to_idx: Dict[str, int] = {}
        self.idx_to_id: Dict[int, str] = {}
        self.metadata: Dict[str, Dict[str, Any]] = {}
        
        self._load_or_create()
    
    def _load_or_create(self):
        if not FAISS_AVAILABLE:
            print("[VectorStore] FAISS not available, using fallback")
            self._vectors: Dict[str, np.ndarray] = {}
            return
        
        if self.index_file.exists() and self.metadata_file.exists():
            self._load()
        else:
            self._create_new()
    
    def _create_new(self):
        if FAISS_AVAILABLE:
            self.index = faiss.IndexFlatIP(self.dimension)
        self.id_to_idx = {}
        self.idx_to_id = {}
        self.metadata = {}
    
    def _load(self):
        if not FAISS_AVAILABLE:
            return
        
        try:
            self.index = faiss.read_index(str(self.index_file))
            with open(self.metadata_file, "r") as f:
                data = json.load(f)
                self.id_to_idx = data.get("id_to_idx", {})
                self.idx_to_id = {int(k): v for k, v in data.get("idx_to_id", {}).items()}
                self.metadata = data.get("metadata", {})
            print(f"[VectorStore] Loaded {len(self.id_to_idx)} vectors from {self.index_name}")
        except Exception as e:
            print(f"[VectorStore] Error loading index: {e}")
            self._create_new()
    
    def save(self):
        if not FAISS_AVAILABLE:
            return
        
        try:
            faiss.write_index(self.index, str(self.index_file))
            with open(self.metadata_file, "w") as f:
                json.dump({
                    "id_to_idx": self.id_to_idx,
                    "idx_to_id": {str(k): v for k, v in self.idx_to_id.items()},
                    "metadata": self.metadata,
                }, f)
            print(f"[VectorStore] Saved {len(self.id_to_idx)} vectors to {self.index_name}")
        except Exception as e:
            print(f"[VectorStore] Error saving index: {e}")
    
    def add(
        self,
        id: str,
        embedding: np.ndarray,
        metadata: Optional[Dict[str, Any]] = None,
    ):
        """Add a single vector with optional metadata."""
        embedding = embedding.astype(np.float32).reshape(1, -1)
        
        if not FAISS_AVAILABLE:
            self._vectors[id] = embedding.flatten()
            if metadata:
                self.metadata[id] = metadata
            return
        
        if id in self.id_to_idx:
            self.remove(id)
        
        idx = self.index.ntotal
        self.index.add(embedding)
        
        self.id_to_idx[id] = idx
        self.idx_to_id[idx] = id
        
        if metadata:
            self.metadata[id] = metadata
    
    def add_batch(
        self,
        ids: List[str],
        embeddings: np.ndarray,
        metadata_list: Optional[List[Dict[str, Any]]] = None,
    ):
        """Add multiple vectors at once."""
        if len(ids) != embeddings.shape[0]:
            raise ValueError("Number of IDs must match number of embeddings")
        
        for i, id in enumerate(ids):
            meta = metadata_list[i] if metadata_list else None
            self.add(id, embeddings[i], meta)
    
    def remove(self, id: str):
        """Remove a vector by ID."""
        if id not in self.id_to_idx:
            return
        
        if id in self.metadata:
            del self.metadata[id]
        
        del self.id_to_idx[id]
    
    def search(
        self,
        query_embedding: np.ndarray,
        k: int = 10,
    ) -> List[Tuple[str, float, Dict[str, Any]]]:
        """
        Search for k nearest neighbors.
        
        Returns:
            List of (id, similarity_score, metadata) tuples
        """
        if not FAISS_AVAILABLE:
            results = []
            query = query_embedding.flatten()
            for id, vec in self._vectors.items():
                sim = float(np.dot(query, vec) / (np.linalg.norm(query) * np.linalg.norm(vec) + 1e-9))
                results.append((id, sim, self.metadata.get(id, {})))
            results.sort(key=lambda x: x[1], reverse=True)
            return results[:k]
        
        if self.index.ntotal == 0:
            return []
        
        query = query_embedding.astype(np.float32).reshape(1, -1)
        
        actual_k = min(k, self.index.ntotal)
        distances, indices = self.index.search(query, actual_k)
        
        results = []
        for i, idx in enumerate(indices[0]):
            if idx == -1:
                continue
            id = self.idx_to_id.get(int(idx))
            if id and id in self.id_to_idx:
                results.append((
                    id,
                    float(distances[0][i]),
                    self.metadata.get(id, {}),
                ))
        
        return results
    
    def get(self, id: str) -> Optional[Tuple[np.ndarray, Dict[str, Any]]]:
        """Get a vector and its metadata by ID."""
        if id not in self.id_to_idx:
            return None
        
        if not FAISS_AVAILABLE:
            return self._vectors.get(id), self.metadata.get(id, {})
        
        idx = self.id_to_idx[id]
        vector = faiss.rev_swig_ptr(
            self.index.get_xb()[idx * self.dimension:],
            self.dimension
        ).copy()
        
        return vector, self.metadata.get(id, {})
    
    def count(self) -> int:
        """Return the number of vectors in the store."""
        if not FAISS_AVAILABLE:
            return len(self._vectors)
        return len(self.id_to_idx)
    
    def clear(self):
        """Clear all vectors from the store."""
        self._create_new()
        if self.index_file.exists():
            os.remove(self.index_file)
        if self.metadata_file.exists():
            os.remove(self.metadata_file)


class TalentVectorStore(VectorStore):
    """Vector store specialized for talent/candidate profiles."""
    
    def __init__(self, store_path: str = "ai_layer/data"):
        super().__init__(
            dimension=384,
            store_path=store_path,
            index_name="talents",
        )


class JobVectorStore(VectorStore):
    """Vector store specialized for job postings."""
    
    def __init__(self, store_path: str = "ai_layer/data"):
        super().__init__(
            dimension=384,
            store_path=store_path,
            index_name="jobs",
        )
