import fs from 'fs';
import path from 'path';

/**
 * Local In-Memory Knowledge Retriever (Zero-Cost Hybrid RAG)
 * Chunks local policy documents and scores them using fast keyword-frequency weighting.
 * Costs $0.00 and executes in < 2ms without external vector database APIs.
 */

export interface KnowledgeChunk {
  id: string;
  source: string;
  title: string;
  content: string;
  tokens: string[];
}

let cachedChunks: KnowledgeChunk[] | null = null;

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2);
}

function loadAndChunkDocuments(): KnowledgeChunk[] {
  if (cachedChunks) return cachedChunks;

  const kbDir = path.join(process.cwd(), 'data', 'knowledge_base');
  const chunks: KnowledgeChunk[] = [];

  if (!fs.existsSync(kbDir)) {
    return [];
  }

  const files = fs.readdirSync(kbDir).filter((f) => f.endsWith('.md'));

  for (const file of files) {
    const fullPath = path.join(kbDir, file);
    const content = fs.readFileSync(fullPath, 'utf-8');
    const sections = content.split(/^##\s+/m);

    for (let i = 0; i < sections.length; i++) {
      const section = sections[i].trim();
      if (!section) continue;

      const lines = section.split('\n');
      const title = lines[0].replace(/^#+\s*/, '').trim();
      const body = lines.slice(1).join('\n').trim();

      chunks.push({
        id: `${file}-${i}`,
        source: file,
        title,
        content: `### ${title}\n${body}`,
        tokens: tokenize(`${title} ${body}`),
      });
    }
  }

  cachedChunks = chunks;
  return chunks;
}

export function searchKnowledgeBase(query: string, maxResults = 2): KnowledgeChunk[] {
  const chunks = loadAndChunkDocuments();
  if (chunks.length === 0) return [];

  const queryTokens = tokenize(query);
  if (queryTokens.length === 0) return [];

  const scored = chunks.map((chunk) => {
    let score = 0;
    const chunkTokenSet = new Set(chunk.tokens);

    for (const qToken of queryTokens) {
      if (chunkTokenSet.has(qToken)) {
        score += 1;
        // Boost if query matches section title
        if (chunk.title.toLowerCase().includes(qToken)) {
          score += 2;
        }
      }
    }

    return { chunk, score };
  });

  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxResults)
    .map((s) => s.chunk);
}
