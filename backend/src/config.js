import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

export const config = {
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  qdrantUrl: process.env.QDRANT_URL || 'http://qdrant:6333',
  qdrantApiKey: process.env.QDRANT_API_KEY || '',
  qdrantCollection: process.env.QDRANT_COLLECTION || 'codebase_qa',
  embeddingModel: process.env.EMBEDDING_MODEL || 'text-embedding-3-small',
  embeddingDim: parseInt(process.env.EMBEDDING_DIM || '1536', 10),
  chatModel: process.env.CHAT_MODEL || 'gpt-4o-mini',
  chunkLines: parseInt(process.env.CHUNK_LINES || '60', 10),
  chunkOverlapLines: parseInt(process.env.CHUNK_OVERLAP_LINES || '10', 10),
  maxFileSizeMb: parseInt(process.env.MAX_FILE_SIZE_MB || '5', 10),
  allowedOrigins: process.env.ALLOWED_ORIGINS
    ? process.env.ALLOWED_ORIGINS.split(',').map((o) => o.trim())
    : ['http://localhost:5173'],
};

export const TEXT_EXTENSIONS = new Set([
  '.py', '.js', '.jsx', '.ts', '.tsx', '.java', '.go', '.rs', '.rb',
  '.c', '.h', '.cpp', '.hpp', '.cs', '.php', '.kt', '.swift', '.scala',
  '.md', '.mdx', '.txt', '.rst', '.json', '.yaml', '.yml', '.toml',
  '.sql', '.sh', '.dockerfile', '.env.example', '.xml', '.html', '.css',
  '.proto', '.graphql',
]);

export const IGNORE_DIRS = new Set([
  'node_modules', '.git', 'venv', '.venv', '__pycache__', 'dist',
  'build', '.next', 'target', '.idea', '.vscode', 'coverage',
]);
