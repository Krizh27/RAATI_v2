import fs from 'fs';
import path from 'path';
import pdfParse from 'pdf-parse';

// ── Simple recursive text splitter (replaces @langchain/textsplitters) ───────
function splitText(text, chunkSize = 800, chunkOverlap = 100) {
  const separators = ['\n\n', '\n', '. ', ' ', ''];
  const chunks = [];

  function splitWith(str, sepIndex) {
    if (str.length <= chunkSize || sepIndex >= separators.length) {
      if (str.trim().length > 0) chunks.push(str.trim());
      return;
    }
    const sep = separators[sepIndex];
    const parts = sep ? str.split(sep) : [str];

    let current = '';
    for (const part of parts) {
      const candidate = current ? current + sep + part : part;
      if (candidate.length <= chunkSize) {
        current = candidate;
      } else {
        if (current.trim()) chunks.push(current.trim());
        // Overlap: start next chunk with the tail of the previous chunk
        const overlap = current.slice(-chunkOverlap);
        current = overlap ? overlap + sep + part : part;
        // If a single part is still too large, recurse with next separator
        if (current.length > chunkSize) {
          splitWith(current, sepIndex + 1);
          current = '';
        }
      }
    }
    if (current.trim()) chunks.push(current.trim());
  }

  splitWith(text, 0);
  return chunks;
}
import { OpenAI } from 'openai';
import { QdrantClient } from '@qdrant/js-client-rest';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const qdrant = new QdrantClient({
  url:    process.env.QDRANT_URL,
  apiKey: process.env.QDRANT_API_KEY,
});

const COLLECTION  = process.env.QDRANT_COLLECTION;
const VECTOR_SIZE = 1536; // text-embedding-3-small

// ── Ensure collection exists ──────────────────────────────────────────────────
async function ensureCollection() {
  try {
    await qdrant.getCollection(COLLECTION);
    console.log(`[Qdrant] Collection "${COLLECTION}" exists.`);
  } catch (_err) {
    console.log(`[Qdrant] Creating collection "${COLLECTION}" (size=${VECTOR_SIZE}, Cosine)...`);
    await qdrant.createCollection(COLLECTION, {
      vectors: { size: VECTOR_SIZE, distance: 'Cosine' },
    });
    await qdrant.createPayloadIndex(COLLECTION, {
      field_name: 'sessionId',
      field_schema: 'keyword',
    });
    console.log(`[Qdrant] Collection and sessionId index created.`);
  }
}

// ── Main indexing function ────────────────────────────────────────────────────
async function indexResume(filePath, sessionId) {
  const filename = path.basename(filePath);
  console.log(`\n[Resume] ── Starting indexing ──────────────────────────`);
  console.log(`[Resume] File    : ${filename}`);
  console.log(`[Resume] Session : ${sessionId}`);

  // STEP 1: Extract text with pdf-parse
  console.log(`\n[Resume] STEP 1: Extracting text from PDF...`);
  const dataBuffer = fs.readFileSync(filePath);
  let pdfData;
  try {
    pdfData = await pdfParse(dataBuffer);
  } catch (parseErr) {
    throw new Error(`pdf-parse failed: ${parseErr.message}`);
  }

  const fullText = pdfData.text || '';
  const pageCount = pdfData.numpages || 1;

  if (fullText.trim().length < 20) {
    throw new Error(
      `PDF extraction returned nearly empty text (${fullText.length} chars). ` +
      'The PDF may be image-based or password-protected.'
    );
  }

  console.log(`[Resume] Pages extracted : ${pageCount}`);
  console.log(`[Resume] Total characters: ${fullText.length}`);
  console.log(`[Resume] Preview (first 300 chars):\n${fullText.substring(0, 300)}\n`);

  // STEP 2: Split into chunks
  console.log(`[Resume] STEP 2: Splitting into chunks (size=800, overlap=100)...`);
  const chunkTexts = splitText(fullText, 800, 100);


  if (!chunkTexts || chunkTexts.length === 0) {
    throw new Error('Text splitter produced zero chunks. Aborting.');
  }

  console.log(`[Resume] Chunks produced: ${chunkTexts.length}`);
  chunkTexts.forEach((t, i) => console.log(`  Chunk ${i}: ${t.length} chars`));

  // STEP 3: Ensure Qdrant collection
  console.log(`\n[Resume] STEP 3: Ensuring Qdrant collection...`);
  await ensureCollection();

  // Delete any existing vectors from a previous upload in this session
  try {
    await qdrant.delete(COLLECTION, {
      filter: { must: [{ key: 'sessionId', match: { value: sessionId } }] },
    });
    console.log(`[Qdrant] Cleared old vectors for session "${sessionId}".`);
  } catch (_e) {
    // No existing vectors — that's fine
  }

  // STEP 4: Generate embeddings
  console.log(`\n[Resume] STEP 4: Generating embeddings...`);
  const points = [];

  for (let i = 0; i < chunkTexts.length; i++) {
    const text = chunkTexts[i];
    const resp = await openai.embeddings.create({
      model: 'text-embedding-3-small',
      input: text,
    });

    points.push({
      id:      Date.now() * 1000 + i,  // unique numeric ID
      vector:  resp.data[0].embedding,
      payload: {
        text,
        source:     filename,
        chunkIndex: i,
        sessionId,
      },
    });

    process.stdout.write(`  Embedded chunk ${i + 1}/${chunkTexts.length}\r`);
  }
  console.log(`\n[Resume] Generated ${points.length} embeddings.`);

  // STEP 5: Upsert into Qdrant
  console.log(`\n[Resume] STEP 5: Upserting into Qdrant collection "${COLLECTION}"...`);
  await qdrant.upsert(COLLECTION, { wait: true, points });
  console.log(`[Qdrant] ✓ Upserted ${points.length} vectors.`);
  console.log(`[Resume] ── Indexing complete ──────────────────────────\n`);

  return {
    charCount:  fullText.length,
    pageCount,
    chunkCount: chunkTexts.length,
    fullText,
  };
}

export { indexResume };
