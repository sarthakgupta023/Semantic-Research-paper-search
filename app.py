import os
import pickle

import faiss
import numpy as np
import pandas as pd
from sentence_transformers import SentenceTransformer


DATA_PATH = "data/papers.csv"
INDEX_DIR = "index"
INDEX_PATH = os.path.join(INDEX_DIR, "papers.index")
METADATA_PATH = os.path.join(INDEX_DIR, "metadata.pkl")


def load_papers(path: str) -> pd.DataFrame:
    """
    Loads the research paper dataset from CSV and validates required columns.
    """
    if not os.path.exists(path):
        raise FileNotFoundError(f"Dataset not found at {path}")

    df = pd.read_csv(path)

    required_columns = {"title", "abstract", "url", "category"}
    missing_columns = required_columns - set(df.columns)

    if missing_columns:
        raise ValueError(f"Missing columns in CSV: {missing_columns}")

    df = df.dropna(subset=["title", "abstract"]).reset_index(drop=True)

    df["search_text"] = df["title"] + ". " + df["abstract"]

    return df


def generate_embeddings(texts: list[str]) -> np.ndarray:
    """
    Converts paper text into dense vector embeddings using Sentence Transformers.
    """
    model = SentenceTransformer("all-MiniLM-L6-v2")

    embeddings = model.encode(
        texts,
        convert_to_numpy=True,
        show_progress_bar=True,
        normalize_embeddings=True
    )

    return embeddings.astype("float32")


def build_faiss_index(embeddings: np.ndarray) -> faiss.IndexFlatIP:
    """
    Builds a FAISS index for fast similarity search.
    """
    dimension = embeddings.shape[1]

    index = faiss.IndexFlatIP(dimension)
    index.add(embeddings)

    return index


def save_index_and_metadata(index: faiss.IndexFlatIP, metadata: list[dict]) -> None:
    """
    Saves FAISS index and paper metadata to disk.
    """
    os.makedirs(INDEX_DIR, exist_ok=True)

    faiss.write_index(index, INDEX_PATH)

    with open(METADATA_PATH, "wb") as file:
        pickle.dump(metadata, file)


def main():
    print("Loading papers from CSV...")
    df = load_papers(DATA_PATH)

    print("Generating embeddings...")
    embeddings = generate_embeddings(df["search_text"].tolist())

    print("Building FAISS index...")
    index = build_faiss_index(embeddings)

    print("Saving index and metadata...")
    metadata = df[["title", "abstract", "url", "category"]].to_dict(orient="records")
    save_index_and_metadata(index, metadata)

    print(f"Done. Indexed {len(metadata)} papers.")
    print(f"FAISS index saved at: {INDEX_PATH}")
    print(f"Metadata saved at: {METADATA_PATH}")


if __name__ == "__main__":
    main()