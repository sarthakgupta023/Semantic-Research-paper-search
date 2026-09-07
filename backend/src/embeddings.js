import OpenAI from 'openai';
import { config } from './config.js';

const openai = new OpenAI({
  apiKey: config.openaiApiKey,
});

export async function embedTexts(texts) {
  if (!texts || texts.length === 0) {
    return [];
  }
  const response = await openai.embeddings.create({
    model: config.embeddingModel,
    input: texts,
  });
  return response.data.map((item) => item.embedding);
}

export async function embedQuery(text) {
  const vectors = await embedTexts([text]);
  return vectors[0];
}
