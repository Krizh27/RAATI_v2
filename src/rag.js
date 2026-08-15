import { OpenAI } from 'openai';
import { QdrantClient } from '@qdrant/js-client-rest';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const qdrant = new QdrantClient({
  url:    process.env.QDRANT_URL,
  apiKey: process.env.QDRANT_API_KEY,
});

const COLLECTION = process.env.QDRANT_COLLECTION;

/**
 * @param {string} question    - Natural-language question
 * @param {string} sessionId   - Filter results to this session's vectors
 * @param {string} userId      - Filter results to this user's vectors for isolation
 * @param {number} topK        - Number of chunks to retrieve (default: 3)
 * @returns {Array<{text, score, chunkIndex, source}>}
 */
async function retrieveChunks(question, sessionId, userId, topK = 3) {
  // 1. Embed the question
  const embResp = await openai.embeddings.create({
    model: 'text-embedding-3-small',
    input: question,
  });
  const queryVector = embResp.data[0].embedding;

  const mustConditions = [];
  if (sessionId) mustConditions.push({ key: 'sessionId', match: { value: sessionId } });
  if (userId) mustConditions.push({ key: 'userId', match: { value: userId } });

  // 2. Search Qdrant (filtered to this session's and user's vectors)
  const response = await qdrant.query(COLLECTION, {
    query:       queryVector,
    limit:       topK,
    with_payload: true,
    filter: mustConditions.length > 0 ? { must: mustConditions } : undefined,
  });
  const searchResult = response.points;

  // 3. Debug log — intentional, confirms retrieval pipeline is working
  console.log(`\n[RAG] ── Retrieval Debug ─────────────────────────────`);
  console.log(`[RAG] QUESTION: ${question}`);
  searchResult.forEach((hit, i) => {
    console.log(`\n[RAG] RETRIEVED CHUNK ${i + 1}`);
    console.log(`      Score : ${hit.score.toFixed(4)}`);
    console.log(`      Source: ${hit.payload.source}  ChunkIdx: ${hit.payload.chunkIndex}`);
    console.log(`      Text  : ${hit.payload.text.substring(0, 250)}${hit.payload.text.length > 250 ? '...' : ''}`);
  });
  console.log(`[RAG] ─────────────────────────────────────────────────\n`);

  // 4. Return structured result
  return searchResult.map(hit => ({
    text:       hit.payload.text,
    score:      hit.score,
    chunkIndex: hit.payload.chunkIndex,
    source:     hit.payload.source,
  }));
}

export { retrieveChunks };
