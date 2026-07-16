from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    openai_api_key: str
    qdrant_url: str = "http://qdrant:6333"
    qdrant_api_key: str = ""
    qdrant_collection: str = "codebase_qa"
    embedding_model: str = "text-embedding-3-small"
    embedding_dim: int = 1536
    chat_model: str = "gpt-4o-mini"
    chunk_lines: int = 60
    chunk_overlap_lines: int = 10
    max_file_size_mb: int = 5
    allowed_origins: str = "http://localhost:5173"

    class Config:
        env_file = ".env"


settings = Settings()

TEXT_EXTENSIONS = {
    ".py", ".js", ".jsx", ".ts", ".tsx", ".java", ".go", ".rs", ".rb",
    ".c", ".h", ".cpp", ".hpp", ".cs", ".php", ".kt", ".swift", ".scala",
    ".md", ".mdx", ".txt", ".rst", ".json", ".yaml", ".yml", ".toml",
    ".sql", ".sh", ".dockerfile", ".env.example", ".xml", ".html", ".css",
    ".proto", ".graphql",
}

IGNORE_DIRS = {
    "node_modules", ".git", "venv", ".venv", "__pycache__", "dist",
    "build", ".next", "target", ".idea", ".vscode", "coverage",
}
