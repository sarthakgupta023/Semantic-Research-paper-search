# RAG Codebase Q&A

An AI tool that lets you chat with your codebase. Upload a `.zip` file or loose source files, ask questions in plain English, and get answers with exact file paths and line numbers.

---

## What It Does

Instead of reading through dozens of files to understand how a project works, you upload your codebase and ask questions directly. 

For example, if you ask:
> *"Where do we check user passwords?"*

The AI finds the relevant code snippets and gives you a clear explanation with exact references like `services/auth.py:45-78`.

---

## How It Works

1. **Upload Code:** Drag and drop individual source files or a `.zip` archive through the web interface.
2. **Chunk & Index:** The backend splits your files into ~60-line snippets, preserving line numbers and function boundaries, and saves them in a vector database (**Qdrant**).
3. **Search & Answer:** When you ask a question, the app searches Qdrant for matching code snippets and sends them to **OpenAI** to generate an answer with exact citations.

---

## Tech Stack

- **Frontend:** React (Vite)
- **Backend:** Node.js (Express)
- **Vector Database:** Qdrant
- **AI Engine:** OpenAI (GPT & Embeddings)
- **Containerization:** Docker & Docker Compose

---

## Key Advantages

- **Exact Line Citations:** Know precisely where code is coming from (`filename:start_line-end_line`).
- **Instant Onboarding:** Understand complex codebases in minutes instead of spending hours reading source files.
- **Multi-Project Isolation:** Index and search multiple codebases separately in one database.
- **Smart Chunking:** Cuts code near natural function and class boundaries so context is preserved.
