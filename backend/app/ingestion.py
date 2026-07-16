import io
import zipfile
from pathlib import Path

from fastapi import UploadFile

from app.chunking import chunk_file
from app.config import IGNORE_DIRS, TEXT_EXTENSIONS, settings
from app.embeddings import embed_texts
from app.vector_store import upsert_chunks

MAX_BYTES = settings.max_file_size_mb * 1024 * 1024
EMBED_BATCH_SIZE = 64


def _is_ignored(path: str) -> bool:
    parts = Path(path).parts
    return any(p in IGNORE_DIRS for p in parts)


def _is_text_file(path: str) -> bool:
    ext = Path(path).suffix.lower()
    return ext in TEXT_EXTENSIONS


def _decode(raw: bytes) -> str | None:
    try:
        return raw.decode("utf-8")
    except UnicodeDecodeError:
        return None


def _extract_files_from_zip(raw: bytes) -> list[tuple[str, str]]:
    files = []
    with zipfile.ZipFile(io.BytesIO(raw)) as zf:
        for info in zf.infolist():
            if info.is_dir() or _is_ignored(info.filename):
                continue
            if not _is_text_file(info.filename):
                continue
            if info.file_size > MAX_BYTES:
                continue
            content = _decode(zf.read(info.filename))
            if content is not None:
                files.append((info.filename, content))
    return files


async def process_uploads(project: str, files: list[UploadFile]) -> dict:
    collected: list[tuple[str, str]] = []
    skipped: list[str] = []

    for f in files:
        raw = await f.read()
        if len(raw) > MAX_BYTES and not f.filename.endswith(".zip"):
            skipped.append(f.filename)
            continue

        if f.filename.endswith(".zip"):
            collected.extend(_extract_files_from_zip(raw))
            continue

        if not _is_text_file(f.filename) or _is_ignored(f.filename):
            skipped.append(f.filename)
            continue

        content = _decode(raw)
        if content is None:
            skipped.append(f.filename)
            continue

        collected.append((f.filename, content))

    all_chunks = []
    for file_path, content in collected:
        all_chunks.extend(chunk_file(file_path, content))

    total_indexed = 0
    for i in range(0, len(all_chunks), EMBED_BATCH_SIZE):
        batch = all_chunks[i : i + EMBED_BATCH_SIZE]
        vectors = embed_texts([c["text"] for c in batch])
        upsert_chunks(project, batch, vectors)
        total_indexed += len(batch)

    return {
        "project": project,
        "files_indexed": len(collected),
        "chunks_indexed": total_indexed,
        "skipped_files": skipped,
    }
