import path from 'path';
import { config } from './config.js';

const LANGUAGE_MAP = {
  '.py': 'python',
  '.js': 'javascript',
  '.jsx': 'javascript',
  '.ts': 'typescript',
  '.tsx': 'typescript',
  '.java': 'java',
  '.go': 'go',
  '.rs': 'rust',
  '.rb': 'ruby',
  '.c': 'c',
  '.h': 'c',
  '.cpp': 'cpp',
  '.hpp': 'cpp',
  '.cs': 'csharp',
  '.php': 'php',
  '.kt': 'kotlin',
  '.swift': 'swift',
  '.scala': 'scala',
  '.md': 'markdown',
  '.mdx': 'markdown',
  '.txt': 'text',
  '.json': 'json',
  '.yaml': 'yaml',
  '.yml': 'yaml',
  '.sql': 'sql',
  '.sh': 'bash',
  '.html': 'html',
  '.css': 'css',
};

const BOUNDARY_PREFIXES = [
  'def ',
  'class ',
  'function ',
  'func ',
  'public ',
  'private ',
  'protected ',
  'export ',
  'async def ',
  'impl ',
  'interface ',
  'struct ',
  '@app.',
  '#',
  '##',
];

export function detectLanguage(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return LANGUAGE_MAP[ext] || 'text';
}

function isBoundary(line) {
  const stripped = line.trim();
  return BOUNDARY_PREFIXES.some((prefix) => stripped.startsWith(prefix));
}

export function chunkFile(filePath, content) {
  const lines = content.split(/\r?\n/);
  if (!lines || lines.length === 0) {
    return [];
  }

  const target = config.chunkLines;
  const overlap = config.chunkOverlapLines;
  const language = detectLanguage(filePath);

  const chunks = [];
  let start = 0;
  const n = lines.length;

  while (start < n) {
    let end = Math.min(start + target, n);

    if (end < n) {
      const searchLimit = Math.min(end + Math.floor(target / 2), n);
      for (let i = end; i < searchLimit; i++) {
        if (isBoundary(lines[i])) {
          end = i;
          break;
        }
      }
    }

    const chunkLines = lines.slice(start, end);
    const text = chunkLines.join('\n').trim();

    if (text) {
      chunks.push({
        file_path: filePath,
        language,
        start_line: start + 1,
        end_line: end,
        text,
      });
    }

    if (end >= n) {
      break;
    }

    start = Math.max(end - overlap, start + 1);
  }

  return chunks;
}
