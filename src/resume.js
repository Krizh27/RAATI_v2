import fs from 'fs';
import path from 'path';
import pdfParse from 'pdf-parse';

export class ValidationError extends Error {
  constructor(message, code) {
    super(message);
    this.name = 'ValidationError';
    this.code = code;
  }
}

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
    console.log(`[Qdrant] Collection created.`);
  }

  try {
    await qdrant.createPayloadIndex(COLLECTION, {
      field_name: 'sessionId',
      field_schema: 'keyword',
    });
    await qdrant.createPayloadIndex(COLLECTION, {
      field_name: 'userId',
      field_schema: 'keyword',
    });
    console.log(`[Qdrant] Payload indexes verified/created.`);
  } catch (_err) {
    // Usually means it already exists, which is fine
  }
}

async function validateResume(filePath) {
  console.log(`\n[Resume] STEP 1: Validating File Type...`);
  
  // 1. Check Magic Number (%PDF-)
  const buffer = fs.readFileSync(filePath);
  if (buffer.length < 5) {
    throw new ValidationError('File is too small to be a valid PDF.', 'INVALID_FILE');
  }
  const magic = buffer.toString('utf8', 0, 5);
  if (magic !== '%PDF-') {
    throw new ValidationError('Uploaded file is not a genuine PDF.', 'INVALID_FILE');
  }

  console.log(`[Resume] STEP 2: Extracting Text...`);
  let pdfData;
  try {
    pdfData = await pdfParse(buffer);
  } catch (parseErr) {
    throw new ValidationError(`pdf-parse failed: ${parseErr.message}`, 'PDF_READ_ERROR');
  }

  const fullText = pdfData.text || '';
  const pageCount = pdfData.numpages || 1;
  const MIN_LENGTH = parseInt(process.env.MIN_RESUME_TEXT_LENGTH, 10) || 500;

  if (fullText.trim().length < MIN_LENGTH) {
    throw new ValidationError(
      `Extracted text is too short (${fullText.trim().length} chars). Required: ${MIN_LENGTH}.`,
      'PDF_READ_ERROR'
    );
  }

  console.log(`[Resume] STEP 3: Heuristic Checks...`);
  const keywords = ['education', 'experience', 'skills', 'projects', 'internship', 'certifications', 'summary', 'objective', 'work', 'academic'];
  const lowerText = fullText.toLowerCase();
  const hasKeyword = keywords.some(kw => lowerText.includes(kw));
  if (!hasKeyword) {
    throw new ValidationError('No resume keywords found in the document.', 'NOT_RESUME');
  }

  console.log(`[Resume] STEP 4: LLM Classification...`);
  // Send first 5000 chars for classification
  const classifierText = fullText.substring(0, 5000);
  
  const systemPrompt = `You are a document classifier for a recruitment application.
Determine whether the provided document text represents a candidate resume/CV.
A resume/CV generally contains information about a person's: education, skills, projects, work experience, internships, certifications, or professional background.
The document may be a student/fresher resume and does not need to contain all of these sections.

Return ONLY valid JSON matching this schema:
{
  "classification": "RESUME" | "NOT_RESUME" | "UNCERTAIN",
  "confidence": 0.0,
  "reason": "short explanation"
}

Do not classify a document as RESUME merely because it contains technical words.
A research paper, tutorial, assignment, project documentation, job description, textbook, or company document is NOT a candidate resume.`;

  const completion = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: `Document text:\n${classifierText}` }
    ],
    temperature: 0.1,
    response_format: { type: 'json_object' }
  });

  const classificationStr = completion.choices[0].message.content;
  let classificationResult;
  try {
    classificationResult = JSON.parse(classificationStr);
  } catch (e) {
    console.error('[Resume] JSON parse error on classifier:', classificationStr);
    throw new ValidationError('Classification failed.', 'NOT_RESUME');
  }

  console.log(`[Resume] Classification Result: ${classificationResult.classification} (Confidence: ${classificationResult.confidence}) - ${classificationResult.reason}`);

  if (classificationResult.classification !== 'RESUME') {
    throw new ValidationError(
      `Document classified as ${classificationResult.classification}: ${classificationResult.reason}`,
      'NOT_RESUME'
    );
  }

  return { fullText, pageCount };
}

// ── Main indexing function ────────────────────────────────────────────────────
async function indexResume(filePath, sessionId, userId) {
  const filename = path.basename(filePath);
  console.log(`\n[Resume] ── Starting indexing ──────────────────────────`);
  console.log(`[Resume] File    : ${filename}`);
  console.log(`[Resume] Session : ${sessionId}`);
  console.log(`[Resume] User    : ${userId}`);

  const { fullText, pageCount } = await validateResume(filePath);

  console.log(`[Resume] Pages extracted : ${pageCount}`);
  console.log(`[Resume] Total characters: ${fullText.length}`);
  console.log(`[Resume] Preview (first 300 chars):\n${fullText.substring(0, 300)}\n`);

  // STEP 5: Split into chunks
  console.log(`[Resume] STEP 5: Splitting into chunks (size=800, overlap=100)...`);
  const chunkTexts = splitText(fullText, 800, 100);


  if (!chunkTexts || chunkTexts.length === 0) {
    throw new Error('Text splitter produced zero chunks. Aborting.');
  }

  console.log(`[Resume] Chunks produced: ${chunkTexts.length}`);
  chunkTexts.forEach((t, i) => console.log(`  Chunk ${i}: ${t.length} chars`));

  // STEP 6: Ensure Qdrant collection
  console.log(`\n[Resume] STEP 6: Ensuring Qdrant collection...`);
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

  // STEP 7: Generate embeddings
  console.log(`\n[Resume] STEP 7: Generating embeddings...`);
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
        userId,
      },
    });

    process.stdout.write(`  Embedded chunk ${i + 1}/${chunkTexts.length}\r`);
  }
  console.log(`\n[Resume] Generated ${points.length} embeddings.`);

  // STEP 8: Upsert into Qdrant
  console.log(`\n[Resume] STEP 8: Upserting into Qdrant collection "${COLLECTION}"...`);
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
