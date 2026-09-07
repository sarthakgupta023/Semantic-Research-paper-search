import path from 'path';
import AdmZip from 'adm-zip';
import { config, IGNORE_DIRS, TEXT_EXTENSIONS } from './config.js';
import { chunkFile } from './chunking.js';
import { embedTexts } from './embeddings.js';
import { upsertChunks } from './vectorStore.js';

const MAX_BYTES = config.maxFileSizeMb * 1024 * 1024;
const EMBED_BATCH_SIZE = 64;

function isIgnored(filePath) {
  const parts = filePath.split(/[/\\]/);
  return parts.some((p) => IGNORE_DIRS.has(p));
}

function isTextFile(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return TEXT_EXTENSIONS.has(ext);
}

function decodeUtf8(buffer) {
  try {
    const text = buffer.toString('utf-8');
    // Simple check to ensure not binary full of null replacement chars
    if (text.includes('\uFFFD')) {
      return null;
    }
    return text;
  } catch {
    return null;
  }
}

function extractFilesFromZip(buffer) {
  const files = [];
  try {
    const zip = new AdmZip(buffer);
    const zipEntries = zip.getEntries();

    for (const entry of zipEntries) {
      if (entry.isDirectory || isIgnored(entry.entryName)) {
        continue;
      }
      if (!isTextFile(entry.entryName)) {
        continue;
      }
      if (entry.header.size > MAX_BYTES) {
        continue;
      }
      const raw = entry.getData();
      const content = decodeUtf8(raw);
      if (content !== null) {
        files.push([entry.entryName, content]);
      }
    }
  } catch (err) {
    console.error('Error extracting zip:', err);
  }
  return files;
}

export async function processUploads(project, fileList) {
  const collected = [];
  const skipped = [];

  for (const f of fileList) {
    const filename = f.originalname || f.name || 'file';
    const buffer = f.buffer;

    if (!buffer) {
      skipped.push(filename);
      continue;
    }

    if (buffer.length > MAX_BYTES && !filename.endsWith('.zip')) {
      skipped.push(filename);
      continue;
    }

    if (filename.endsWith('.zip')) {
      const extracted = extractFilesFromZip(buffer);
      collected.push(...extracted);
      continue;
    }

    if (!isTextFile(filename) || isIgnored(filename)) {
      skipped.push(filename);
      continue;
    }

    const content = decodeUtf8(buffer);
    if (content === null) {
      skipped.push(filename);
      continue;
    }

    collected.push([filename, content]);
  }

  const allChunks = [];
  for (const [filePath, content] of collected) {
    const fileChunks = chunkFile(filePath, content);
    allChunks.push(...fileChunks);
  }

  let totalIndexed = 0;
  for (let i = 0; i < allChunks.length; i += EMBED_BATCH_SIZE) {
    const batch = allChunks.slice(i, i + EMBED_BATCH_SIZE);
    const batchTexts = batch.map((c) => c.text);
    const vectors = await embedTexts(batchTexts);
    await upsertChunks(project, batch, vectors);
    totalIndexed += batch.length;
  }

  return {
    project,
    files_indexed: collected.length,
    chunks_indexed: totalIndexed,
    skipped_files: skipped,
  };
}
