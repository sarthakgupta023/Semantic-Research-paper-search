from openai import OpenAI

from app.config import settings
from app.embeddings import embed_query
from app.vector_store import search

client = OpenAI(api_key=settings.openai_api_key)

SYSTEM_PROMPT = """You are a codebase assistant. Answer the user's question using \
ONLY the provided code/document context. Every claim must reference the source \
file and line range it came from, formatted like: (file_path:start_line-end_line). \
If the context does not contain the answer, say so explicitly instead of guessing."""


def build_context(points) -> str:
    blocks = []
    for p in points:
        payload = p.payload
        blocks.append(
            f"### {payload['file_path']}:{payload['start_line']}-{payload['end_line']}\n"
            f"```{payload.get('language', '')}\n{payload['text']}\n```"
        )
    return "\n\n".join(blocks)


def answer_question(project: str, question: str, top_k: int = 6) -> dict:
    query_vector = embed_query(question)
    points = search(project, query_vector, top_k=top_k)

    if not points:
        return {
            "answer": "No indexed content found for this project yet. Upload files first.",
            "sources": [],
        }

    context = build_context(points)
    user_prompt = f"Context:\n{context}\n\nQuestion: {question}"

    completion = client.chat.completions.create(
        model=settings.chat_model,
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": user_prompt},
        ],
        temperature=0.1,
    )

    answer_text = completion.choices[0].message.content

    sources = [
        {
            "file_path": p.payload["file_path"],
            "start_line": p.payload["start_line"],
            "end_line": p.payload["end_line"],
            "score": round(p.score, 4),
            "snippet": p.payload["text"][:300],
        }
        for p in points
    ]

    return {"answer": answer_text, "sources": sources}
