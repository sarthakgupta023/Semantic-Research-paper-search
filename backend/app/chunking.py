from pathlib import Path

from app.config import settings

LANGUAGE_MAP = {
    ".py": "python", ".js": "javascript", ".jsx": "javascript",
    ".ts": "typescript", ".tsx": "typescript", ".java": "java",
    ".go": "go", ".rs": "rust", ".rb": "ruby", ".c": "c", ".h": "c",
    ".cpp": "cpp", ".hpp": "cpp", ".cs": "csharp", ".php": "php",
    ".kt": "kotlin", ".swift": "swift", ".scala": "scala",
    ".md": "markdown", ".mdx": "markdown", ".txt": "text",
    ".json": "json", ".yaml": "yaml", ".yml": "yaml", ".sql": "sql",
    ".sh": "bash", ".html": "html", ".css": "css",
}

# Boundary markers that make good chunk-split points for common languages.
BOUNDARY_PREFIXES = (
    "def ", "class ", "function ", "func ", "public ", "private ",
    "protected ", "export ", "async def ", "impl ", "interface ",
    "struct ", "@app.", "#", "##",
)


def detect_language(file_path: str) -> str:
    ext = Path(file_path).suffix.lower()
    return LANGUAGE_MAP.get(ext, "text")


def _is_boundary(line: str) -> bool:
    stripped = line.strip()
    return any(stripped.startswith(p) for p in BOUNDARY_PREFIXES)


def chunk_file(file_path: str, content: str) -> list[dict]:
    """Splits file content into overlapping, line-numbered chunks.

    Prefers to start a new chunk at a detected boundary line (function,
    class, heading) once the target chunk size is reached, falling back
    to a hard cut so no chunk grows unbounded.
    """
    lines = content.splitlines()
    if not lines:
        return []

    target = settings.chunk_lines
    overlap = settings.chunk_overlap_lines
    language = detect_language(file_path)

    chunks = []
    start = 0
    n = len(lines)

    while start < n:
        end = min(start + target, n)

        if end < n:
            search_limit = min(end + target // 2, n)
            for i in range(end, search_limit):
                if _is_boundary(lines[i]):
                    end = i
                    break

        chunk_lines = lines[start:end]
        text = "\n".join(chunk_lines).strip()

        if text:
            chunks.append({
                "file_path": file_path,
                "language": language,
                "start_line": start + 1,
                "end_line": end,
                "text": text,
            })

        if end >= n:
            break

        start = max(end - overlap, start + 1)

    return chunks
