import os
import pickle
from typing import Dict, List

import faiss
import streamlit as st
from sentence_transformers import SentenceTransformer


INDEX_PATH = "index/papers.index"
METADATA_PATH = "index/metadata.pkl"
EMBEDDING_MODEL_NAME = "all-MiniLM-L6-v2"


@st.cache_resource
def load_embedding_model() -> SentenceTransformer:
    """
    Loads the Sentence Transformer model once and reuses it across Streamlit reruns.
    """
    return SentenceTransformer(EMBEDDING_MODEL_NAME)


@st.cache_resource
def load_faiss_index():
    """
    Loads the saved FAISS index from disk.
    """
    if not os.path.exists(INDEX_PATH):
        raise FileNotFoundError("FAISS index not found. Run: python build_index.py")

    return faiss.read_index(INDEX_PATH)


@st.cache_data
def load_metadata() -> List[Dict]:
    """
    Loads saved paper metadata from disk.
    """
    if not os.path.exists(METADATA_PATH):
        raise FileNotFoundError("Metadata file not found. Run: python build_index.py")

    with open(METADATA_PATH, "rb") as file:
        metadata = pickle.load(file)

    return metadata


def retrieve_papers(query: str, top_k: int) -> List[Dict]:
    """
    Converts the user query into an embedding and retrieves top-k similar papers.
    """
    model = load_embedding_model()
    index = load_faiss_index()
    metadata = load_metadata()

    query_embedding = model.encode(
        [query],
        convert_to_numpy=True,
        normalize_embeddings=True
    ).astype("float32")

    scores, indices = index.search(query_embedding, top_k)

    results = []

    for score, paper_index in zip(scores[0], indices[0]):
        if paper_index == -1:
            continue

        paper = metadata[paper_index].copy()
        paper["score"] = float(score)
        results.append(paper)

    return results


def generate_basic_overview(paper: Dict) -> str:
    """
    Generates a simple non-LLM overview from the paper abstract.
    """
    return f"""
**Problem / Topic:** {paper["title"]}

**Key Idea:** {paper["abstract"][:350]}...

**Category:** {paper["category"]}

**Limitation:** This overview is generated from the title and abstract only, not from the full paper.
"""


def main():
    st.set_page_config(
        page_title="Semantic Research Paper Search",
        page_icon="🔎",
        layout="wide"
    )

    st.title("Semantic Research Paper Search")
    st.write(
        "Retrieve relevant research papers from natural-language queries using embeddings and vector similarity."
    )

    query = st.text_input(
        "Enter your research query",
        placeholder="Example: retrieval augmented generation for question answering"
    )

    col1, col2 = st.columns([1, 1])

    with col1:
        top_k = st.slider(
            "Number of results",
            min_value=1,
            max_value=10,
            value=5
        )

    with col2:
        show_overview = st.checkbox(
            "Show generated overview",
            value=True
        )

    if st.button("Search"):
        if not query.strip():
            st.warning("Please enter a query.")
            return

        with st.spinner("Searching relevant papers..."):
            results = retrieve_papers(query, top_k)

        if not results:
            st.warning("No results found.")
            return

        st.subheader("Top Matching Papers")

        for rank, paper in enumerate(results, start=1):
            st.markdown(f"### {rank}. {paper['title']}")
            st.write(f"**Category:** {paper['category']}")
            st.write(f"**Similarity Score:** {paper['score']:.4f}")
            st.write(paper["abstract"])
            st.markdown(f"[Read Paper]({paper['url']})")

            if show_overview:
                with st.expander("Generated Overview"):
                    st.markdown(generate_basic_overview(paper))

            st.divider()


if __name__ == "__main__":
    main()