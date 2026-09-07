import OpenAI from 'openai';
import { config } from './config.js';
import { embedQuery } from './embeddings.js';
import { search } from './vectorStore.js';

const openai = new OpenAI({
  apiKey: config.openaiApiKey,
});

const SYSTEM_PROMPT = `You are a codebase assistant. Answer the user's question using ONLY the provided code/document context. Every claim must reference the source file and line range it came from, formatted like: (file_path:start_line-end_line). If the context does not contain the answer, say so explicitly instead of guessing.`;

function buildContext(points) {
  const blocks = points.map((p) => {
    const payload = p.payload || {};
    const filePath = payload.file_path || '';
    const startLine = payload.start_line || 1;
    const endLine = payload.end_line || 1;
    const language = payload.language || '';
    const text = payload.text || '';
    return `### ${filePath}:${startLine}-${endLine}\n\`\`\`${language}\n${text}\n\`\`\``;
  });
  return blocks.join('\n\n');
}

export async function answerQuestion(project, question, topK = 6) {
  const queryVector = await embedQuery(question);
  const points = await search(project, queryVector, topK);

  if (!points || points.length === 0) {
    return {
      answer: 'No indexed content found for this project yet. Upload files first.',
      sources: [],
    };
  }

  const context = buildContext(points);
  const userPrompt = `Context:\n${context}\n\nQuestion: ${question}`;

  const completion = await openai.chat.completions.create({
    model: config.chatModel,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: userPrompt },
    ],
    temperature: 0.1,
  });

  const answerText = completion.choices[0]?.message?.content || '';

  const sources = points.map((p) => {
    const payload = p.payload || {};
    const score = typeof p.score === 'number' ? p.score : 0;
    return {
      file_path: payload.file_path || '',
      start_line: payload.start_line || 1,
      end_line: payload.end_line || 1,
      score: Math.round(score * 10000) / 10000,
      snippet: (payload.text || '').slice(0, 300),
    };
  });

  return { answer: answerText, sources };
}
