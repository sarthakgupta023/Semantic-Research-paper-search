import uuid

from qdrant_client import QdrantClient
from qdrant_client.http import models as qmodels

from app.config import settings

client = QdrantClient(
    url=settings.qdrant_url,
    api_key=settings.qdrant_api_key or None,
)


def ensure_collection():
    existing = [c.name for c in client.get_collections().collections]
    if settings.qdrant_collection not in existing:
        client.create_collection(
            collection_name=settings.qdrant_collection,
            vectors_config=qmodels.VectorParams(
                size=settings.embedding_dim,
                distance=qmodels.Distance.COSINE,
            ),
        )
        client.create_payload_index(
            collection_name=settings.qdrant_collection,
            field_name="project",
            field_schema=qmodels.PayloadSchemaType.KEYWORD,
        )


def upsert_chunks(project: str, chunks: list[dict], vectors: list[list[float]]):
    ensure_collection()
    points = []
    for chunk, vector in zip(chunks, vectors):
        payload = {"project": project, **chunk}
        points.append(
            qmodels.PointStruct(
                id=str(uuid.uuid4()),
                vector=vector,
                payload=payload,
            )
        )
    if points:
        client.upsert(collection_name=settings.qdrant_collection, points=points)


def search(project: str, query_vector: list[float], top_k: int = 6):
    ensure_collection()
    results = client.query_points(
        collection_name=settings.qdrant_collection,
        query=query_vector,
        query_filter=qmodels.Filter(
            must=[
                qmodels.FieldCondition(
                    key="project",
                    match=qmodels.MatchValue(value=project),
                )
            ]
        ),
        limit=top_k,
        with_payload=True,
    )
    return results.points


def count_project(project: str) -> int:
    ensure_collection()
    result = client.count(
        collection_name=settings.qdrant_collection,
        count_filter=qmodels.Filter(
            must=[
                qmodels.FieldCondition(
                    key="project",
                    match=qmodels.MatchValue(value=project),
                )
            ]
        ),
    )
    return result.count


def list_projects() -> list[str]:
    ensure_collection()
    seen = set()
    next_offset = None
    while True:
        records, next_offset = client.scroll(
            collection_name=settings.qdrant_collection,
            with_payload=["project"],
            limit=200,
            offset=next_offset,
        )
        for r in records:
            seen.add(r.payload.get("project"))
        if next_offset is None:
            break
    return sorted(p for p in seen if p)


def delete_project(project: str):
    ensure_collection()
    client.delete(
        collection_name=settings.qdrant_collection,
        points_selector=qmodels.FilterSelector(
            filter=qmodels.Filter(
                must=[
                    qmodels.FieldCondition(
                        key="project",
                        match=qmodels.MatchValue(value=project),
                    )
                ]
            )
        ),
    )
