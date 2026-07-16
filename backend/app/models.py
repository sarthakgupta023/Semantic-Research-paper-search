from pydantic import BaseModel


class ChunkPayload(BaseModel):
    project: str
    file_path: str
    language: str
    start_line: int
    end_line: int
    text: str


class UploadResponse(BaseModel):
    project: str
    files_indexed: int
    chunks_indexed: int
    skipped_files: list[str]


class ChatRequest(BaseModel):
    project: str
    question: str
    top_k: int = 6


class SourceRef(BaseModel):
    file_path: str
    start_line: int
    end_line: int
    score: float
    snippet: str


class ChatResponse(BaseModel):
    answer: str
    sources: list[SourceRef]


class ProjectInfo(BaseModel):
    project: str
    chunk_count: int
