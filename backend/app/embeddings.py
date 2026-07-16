from openai import OpenAI

from app.config import settings

client = OpenAI(api_key=settings.openai_api_key)


def embed_texts(texts: list[str]) -> list[list[float]]:
    if not texts:
        return []
    response = client.embeddings.create(
        model=settings.embedding_model,
        input=texts,
    )
    return [d.embedding for d in response.data]


def embed_query(text: str) -> list[float]:
    return embed_texts([text])[0]
