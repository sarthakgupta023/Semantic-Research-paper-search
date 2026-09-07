import { QdrantClient } from '@qdrant/js-client-rest';
import { randomUUID } from 'crypto';
import { config } from './config.js';

export const client = new QdrantClient({
  url: config.qdrantUrl,
  apiKey: config.qdrantApiKey || undefined,
});

export async function ensureCollection() {
  const result = await client.getCollections();
  const existingNames = (result.collections || []).map((c) => c.name);

  if (!existingNames.includes(config.qdrantCollection)) {
    await client.createCollection(config.qdrantCollection, {
      vectors: {
        size: config.embeddingDim,
        distance: 'Cosine',
      },
    });

    await client.createPayloadIndex(config.qdrantCollection, {
      field_name: 'project',
      field_schema: 'keyword',
    });
  }
}

export async function upsertChunks(project, chunks, vectors) {
  await ensureCollection();
  const points = chunks.map((chunk, index) => ({
    id: randomUUID(),
    vector: vectors[index],
    payload: {
      project,
      ...chunk,
    },
  }));

  if (points.length > 0) {
    await client.upsert(config.qdrantCollection, { points });
  }
}

export async function search(project, queryVector, topK = 6) {
  await ensureCollection();
  
  const filter = {
    must: [
      {
        key: 'project',
        match: { value: project },
      },
    ],
  };

  // Check if client supports query or search
  if (typeof client.query === 'function') {
    const res = await client.query(config.qdrantCollection, {
      query: queryVector,
      filter,
      limit: topK,
      with_payload: true,
    });
    return res.points || res.result || [];
  }

  const res = await client.search(config.qdrantCollection, {
    vector: queryVector,
    filter,
    limit: topK,
    with_payload: true,
  });
  return res || [];
}

export async function countProject(project) {
  await ensureCollection();
  const result = await client.count(config.qdrantCollection, {
    filter: {
      must: [
        {
          key: 'project',
          match: { value: project },
        },
      ],
    },
  });
  return result.count;
}

export async function listProjects() {
  await ensureCollection();
  const seen = new Set();
  let nextOffset = null;

  while (true) {
    const response = await client.scroll(config.qdrantCollection, {
      with_payload: ['project'],
      limit: 200,
      offset: nextOffset,
    });

    const records = response.points || response.result?.points || [];
    for (const r of records) {
      if (r.payload && r.payload.project) {
        seen.add(r.payload.project);
      }
    }

    nextOffset = response.next_page_offset || response.result?.next_page_offset;
    if (!nextOffset) {
      break;
    }
  }

  return Array.from(seen).sort();
}

export async function deleteProject(project) {
  await ensureCollection();
  await client.delete(config.qdrantCollection, {
    filter: {
      must: [
        {
          key: 'project',
          match: { value: project },
        },
      ],
    },
  });
}
