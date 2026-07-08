# Semantic Research Paper Search
**Note: The live deployment has expired due to free-tier hosting limits. You can view a full project demo (screenshots/walkthrough) here: [Demo Link] https://portfolio-jade-nine-46.vercel.app/works/research-search**

A semantic search tool that retrieves relevant research papers from natural-language queries using embeddings and vector similarity.

## Objective

The objective of this project is to build a research paper search system that retrieves papers based on semantic meaning rather than exact keyword matching.

## Features

- Natural-language research paper search
- Sentence Transformer embeddings
- FAISS-based vector indexing
- Top-k paper retrieval
- Similarity score display
- Paper title, abstract, category, and URL display
- Structured paper overview generation

## Tech Stack

- Python
- Streamlit
- Pandas
- Sentence Transformers
- FAISS

## Architecture

```text
data/papers.csv
      ↓
build_index.py
      ↓
Sentence Transformer embeddings
      ↓
FAISS vector index
      ↓
index/papers.index + index/metadata.pkl
      ↓
app.py
      ↓
User query
      ↓
Query embedding
      ↓
Top-k vector search
      ↓
Metadata lookup
      ↓
Relevant papers displayed in Streamlit