"""
Vector Store Module
Stores embeddings using FAISS
Local persistence to disk with rebuild safety
"""
import os
import json
import time
import numpy as np
from typing import List, Dict, Optional, Tuple, Any, Callable
from pathlib import Path

try:
    import faiss
    FAISS_AVAILABLE = True
except ImportError:
    FAISS_AVAILABLE = False
    print("[VectorStore] Warning: FAISS not installed. Run: pip install faiss-cpu")

import sys
sys.path.insert(0, str(__file__).rsplit("/", 3)[0])

from ai_layer.audit_log import log_faiss_rebuild, log_index_event


class VectorStore:
    """
    FAISS-based vector store with local persistence.
    Uses Inner Product (IP) index for cosine similarity with normalized vectors.
    Includes rebuild safety on startup.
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
            success = self._load()
            if not success:
                print(f"[VectorStore] Failed to load {self.index_name}, creating new index")
                self._create_new()
        else:
            print(f"[VectorStore] No existing index found for {self.index_name}, creating new")
            self._create_new()
    
    def _create_new(self):
        if FAISS_AVAILABLE:
            self.index = faiss.IndexFlatIP(self.dimension)
        self.id_to_idx = {}
        self.idx_to_id = {}
        self.metadata = {}
        print(f"[VectorStore] Created new {self.index_name} index")
    
    def _load(self) -> bool:
        if not FAISS_AVAILABLE:
            return False
        
        try:
            start_time = time.time()
            self.index = faiss.read_index(str(self.index_file))
            with open(self.metadata_file, "r") as f:
                data = json.load(f)
                self.id_to_idx = data.get("id_to_idx", {})
                self.idx_to_id = {int(k): v for k, v in data.get("idx_to_id", {}).items()}
                self.metadata = data.get("metadata", {})
            
            duration_ms = (time.time() - start_time) * 1000
            count = len(self.id_to_idx)
            print(f"[VectorStore] Loaded {count} vectors from {self.index_name} in {duration_ms:.1f}ms")
            
            log_index_event(
                event_type="index_load",
                index_name=self.index_name,
                count=count,
                duration_ms=duration_ms,
            )
            return True
            
        except Exception as e:
            print(f"[VectorStore] Error loading index: {e}")
            log_faiss_rebuild(
                index_name=self.index_name,
                records_count=0,
                duration_ms=0,
                success=False,
                error=str(e),
            )
            self._create_new()
            return False
    
    def save(self):
        if not FAISS_AVAILABLE:
            return
        
        try:
            start_time = time.time()
            faiss.write_index(self.index, str(self.index_file))
            with open(self.metadata_file, "w") as f:
                json.dump({
                    "id_to_idx": self.id_to_idx,
                    "idx_to_id": {str(k): v for k, v in self.idx_to_id.items()},
                    "metadata": self.metadata,
                }, f)
            
            duration_ms = (time.time() - start_time) * 1000
            count = len(self.id_to_idx)
            print(f"[VectorStore] Saved {count} vectors to {self.index_name} in {duration_ms:.1f}ms")
            
            log_index_event(
                event_type="index_save",
                index_name=self.index_name,
                count=count,
                duration_ms=duration_ms,
            )
        except Exception as e:
            print(f"[VectorStore] Error saving index: {e}")
    
    def rebuild_from_data(
        self,
        data_loader: Callable[[], List[Tuple[str, np.ndarray, Dict[str, Any]]]],
    ) -> bool:
        """
        Rebuild FAISS index from data source.
        Called when index is missing or corrupted.
        
        Args:
            data_loader: Function that returns list of (id, embedding, metadata) tuples
        
        Returns:
            True if rebuild successful
        """
        start_time = time.time()
        print(f"[VectorStore] Starting rebuild of {self.index_name} index...")
        
        try:
            self._create_new()
            
            data = data_loader()
            if not data:
                print(f"[VectorStore] No data to rebuild for {self.index_name}")
                log_faiss_rebuild(
                    index_name=self.index_name,
                    records_count=0,
                    duration_ms=(time.time() - start_time) * 1000,
                    success=True,
                )
                return True
            
            for id, embedding, metadata in data:
                self.add(id, embedding, metadata)
            
            self.save()
            
            duration_ms = (time.time() - start_time) * 1000
            count = len(self.id_to_idx)
            
            print(f"[VectorStore] Rebuilt {self.index_name} with {count} vectors in {duration_ms:.1f}ms")
            
            log_faiss_rebuild(
                index_name=self.index_name,
                records_count=count,
                duration_ms=duration_ms,
                success=True,
            )
            return True
            
        except Exception as e:
            duration_ms = (time.time() - start_time) * 1000
            print(f"[VectorStore] Rebuild failed for {self.index_name}: {e}")
            
            log_faiss_rebuild(
                index_name=self.index_name,
                records_count=0,
                duration_ms=duration_ms,
                success=False,
                error=str(e),
            )
            return False
    
    def add(
        self,
        id: str,
        embedding: np.ndarray,
        metadata: Optional[Dict[str, Any]] = None,
    ):
        """Add a single vector with optional metadata."""
        embedding = embedding.astype(np.float32).reshape(1, -1)
        
        if not FAISS_AVAILABLE:
            if not hasattr(self, '_vectors'):
                self._vectors = {}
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
        """Remove a vector by ID (marks as removed, doesn't physically delete)."""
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
            if not hasattr(self, '_vectors'):
                return []
            results = []
            query = query_embedding.flatten()
            for id, vec in self._vectors.items():
                if id not in self.id_to_idx:
                    continue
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
            if not hasattr(self, '_vectors'):
                return None
            return self._vectors.get(id), self.metadata.get(id, {})
        
        idx = self.id_to_idx[id]
        try:
            vector = faiss.rev_swig_ptr(
                self.index.get_xb()[idx * self.dimension:],
                self.dimension
            ).copy()
            return vector, self.metadata.get(id, {})
        except:
            return None, self.metadata.get(id, {})
    
    def count(self) -> int:
        """Return the number of vectors in the store."""
        if not FAISS_AVAILABLE:
            return len(getattr(self, '_vectors', {}))
        return len(self.id_to_idx)
    
    def clear(self):
        """Clear all vectors from the store."""
        self._create_new()
        if self.index_file.exists():
            os.remove(self.index_file)
        if self.metadata_file.exists():
            os.remove(self.metadata_file)
    
    def health_check(self) -> Dict[str, Any]:
        """Return health status of the index."""
        return {
            "name": self.index_name,
            "count": self.count(),
            "faiss_available": FAISS_AVAILABLE,
            "index_exists": self.index_file.exists(),
            "metadata_exists": self.metadata_file.exists(),
        }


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
