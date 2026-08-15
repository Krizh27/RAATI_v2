import 'dotenv/config';

import express from 'express';
import cors from 'cors';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { OpenAI } from 'openai';
import { fileURLToPath } from 'url';
import pdfParse from 'pdf-parse';
import PDFDocument from 'pdfkit';
import { clerkMiddleware, getAuth } from '@clerk/express';

import { indexResume } from './resume.js';
import { retrieveChunks } from './rag.js';
import { chat, resetInterview, getHistoryLength, getConversationHistory } from './interview.js';
import { transcribeAudio } from './stt.js';
import { synthesize } from './tts.js';
import { evaluateInterview } from './evaluator.js';
import historyRouter from './api/history.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ── App ─────────────────────────────────────────────────────────────────────
const app  = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(cors());
// Serve the React production build instead of the old vanilla public folder
app.use(express.static(path.join(__dirname, '../client/dist')));

// ── Uploads directory ────────────────────────────────────────────────────────
fs.mkdirSync(path.join(__dirname, '../uploads'), { recursive: true });

// ── Multer — PDF ─────────────────────────────────────────────────────────────
const pdfUpload = multer({
  storage: multer.diskStorage({
    destination: path.join(__dirname, '../uploads'),
    filename: (_req, _file, cb) => cb(null, `resume_${Date.now()}.pdf`),
  }),
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'application/pdf') cb(null, true);
    else cb(new Error('Only PDF files are allowed'));
  },
});

// ── Multer — Audio ───────────────────────────────────────────────────────────
const audioUpload = multer({
  storage: multer.diskStorage({
    destination: path.join(__dirname, '../uploads'),
    filename: (_req, file, cb) => {
      // Preserve the extension so Whisper receives the correct format hint
      const ext = file.originalname.split('.').pop() || 'webm';
      cb(null, `audio_${Date.now()}.${ext}`);
    },
  }),
});

// ── In-memory session ─────────────────────────────────────────────────────────
const sessions = {};

function getSession(userId) {
  if (!userId) return null;
  if (!sessions[userId]) {
    sessions[userId] = {
      sessionId:     null,
      resumeIndexed: false,
      companyConfig: null,
      fullResumeText: null,
      evaluation: null,
      isCompleted: false,
      duration: null,           // In seconds
      startTime: null,          // Date.now() timestamp
      completionReason: null,   // "manual", "time_expired", "safety_limit"
      actualDuration: null,     // Duration in seconds when ended
      questionsAsked: 0,
      answersSubmitted: 0
    };
  }
  return sessions[userId];
}

// ── Routes ───────────────────────────────────────────────────────────────────

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use(clerkMiddleware());

const requireAuth = (req, res, next) => {
  const { userId } = getAuth(req);
  if (!userId) {
    return res.status(401).json({ error: 'Unauthenticated' });
  }
  next();
};

// Database API
app.use('/api/db', requireAuth, historyRouter);

// ── Resume: upload + index ───────────────────────────────────────────────────
app.post('/api/resume/upload', requireAuth, pdfUpload.single('resume'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No PDF file provided' });
  }

  const { userId } = getAuth(req);
  const session = getSession(userId);

  const sessionId = `session_${userId}_${Date.now()}`;
  session.sessionId     = sessionId;
  session.resumeIndexed = false;

  try {
    const result = await indexResume(req.file.path, sessionId, userId);
    session.resumeIndexed = true;
    session.fullResumeText = result.fullText;

    res.json({
      success:   true,
      sessionId,
      charCount: result.charCount,
      pageCount: result.pageCount,
      chunkCount: result.chunkCount,
      message: `Indexed ${result.chunkCount} chunks from ${result.pageCount} page(s), ${result.charCount} chars total.`,
    });
  } catch (err) {
    console.error('[Resume Upload Error]', err);
    if (err.name === 'ValidationError') {
      res.status(400).json({ error: err.message, code: err.code });
    } else {
      res.status(500).json({ error: err.message, code: 'FAILED' });
    }
  }
});

// ── RAG: test retrieval + LLM answer ────────────────────────────────────────
app.post('/api/rag/test', requireAuth, async (req, res) => {
  const { question } = req.body;
  if (!question) return res.status(400).json({ error: 'question is required' });

  const userId = getAuth(req).userId;
  const session = getSession(userId);

  if (!session || !session.sessionId || !session.resumeIndexed) {
    return res.status(400).json({ error: 'Please upload and index a resume first.' });
  }

  try {
    // 1. Retrieve chunks
    const retrievedChunks = await retrieveChunks(question, session.sessionId, userId);

    // 2. Build context string (ONLY these chunks go to the LLM — not the full resume)
    const context = retrievedChunks
      .map((c, i) => `[Chunk ${i + 1}]:\n${c.text}`)
      .join('\n\n');

    // 3. Ask LLM to answer strictly from context
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const MODEL  = process.env.OPENAI_LLM_MODEL || 'gpt-4o-mini';

    const completion = await openai.chat.completions.create({
      model: MODEL,
      messages: [
        {
          role: 'system',
          content:
            'You are a resume analysis assistant. Answer ONLY using the provided resume context. ' +
            'If the information is not present in the context, respond with exactly: ' +
            '"I don\'t know based on the resume." ' +
            'Do not invent or assume any information.',
        },
        {
          role: 'user',
          content: `Resume Context:\n${context}\n\nQuestion: ${question}`,
        },
      ],
      temperature: 0.1,
    });

    const answer = completion.choices[0].message.content;

    // 4. Server-side debug log (intentional — confirms RAG is working)
    console.log('\n========== RAG DEBUG ==========');
    console.log(`QUESTION\n${question}\n`);
    retrievedChunks.forEach((c, i) => {
      console.log(`RETRIEVED CHUNK ${i + 1}`);
      console.log('------------------');
      console.log(c.text);
      console.log(`Score: ${c.score}\n`);
    });
    console.log('FINAL LLM ANSWER');
    console.log('------------------');
    console.log(answer);
    console.log('================================\n');

    res.json({ question, retrievedChunks, answer });
  } catch (err) {
    console.error('[RAG Test Error]', err);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/interview/config', requireAuth, (req, res) => {
  const session = getSession(getAuth(req).userId);
  session.companyConfig = req.body;
  console.log('[Server] Saved company config:', session.companyConfig.role);
  res.json({ success: true });
});

app.post('/api/interview/start', requireAuth, (req, res) => {
  const { durationMinutes } = req.body;
  if (!durationMinutes || durationMinutes < 1 || durationMinutes > 30) {
    return res.status(400).json({ error: 'Duration must be between 1 and 30 minutes.' });
  }

  const session = getSession(getAuth(req).userId);

  session.duration = durationMinutes * 60; // store in seconds
  session.startTime = Date.now();
  session.isCompleted = false;
  session.completionReason = null;
  session.actualDuration = null;
  session.questionsAsked = 1; // Assuming the first message starts the 1st question
  session.answersSubmitted = 0;

  console.log(`[Server] Interview started for ${durationMinutes} minutes.`);
  res.json({ success: true });
});

app.post('/api/interview/end', requireAuth, (req, res) => {
  const { reason } = req.body;
  const session = getSession(getAuth(req).userId);
  
  if (!session.isCompleted) {
    session.isCompleted = true;
    session.completionReason = reason || 'manual';
    if (session.startTime) {
      session.actualDuration = Math.floor((Date.now() - session.startTime) / 1000);
    }
    console.log(`[Server] Interview ended manually. Reason: ${session.completionReason}, Actual Duration: ${session.actualDuration}s`);
  }
  
  res.json({ success: true });
});

// ── Interview: text message ──────────────────────────────────────────────────
app.post('/api/interview/message', requireAuth, async (req, res) => {
  const { message, stream } = req.body;
  if (!message) return res.status(400).json({ error: 'message is required' });

  const userId = getAuth(req).userId;
  const session = getSession(userId);

  if (session.isCompleted) {
    return res.status(400).json({ error: 'Interview has already been completed.' });
  }

  // Check if time expired before accepting message
  if (session.startTime && session.duration) {
    const elapsedSeconds = Math.floor((Date.now() - session.startTime) / 1000);
    if (elapsedSeconds >= session.duration) {
      session.isCompleted = true;
      session.completionReason = 'time_expired';
      session.actualDuration = elapsedSeconds;
      return res.status(400).json({ error: 'Interview time expired.' });
    }
  }

  try {
    session.answersSubmitted += 1;
    
    // Retrieve resume context relevant to this message
    let retrievedChunks = [];
    if (session.sessionId && session.resumeIndexed) {
      retrievedChunks = await retrieveChunks(message, session.sessionId, userId);
    }

    const response = await chat(message, retrievedChunks, session.companyConfig, userId);
    const { isCompleted, reply, retrievedChunks: chunks } = response;
    
    if (isCompleted) {
      session.isCompleted = true;
      session.completionReason = 'safety_limit';
      session.actualDuration = session.startTime ? Math.floor((Date.now() - session.startTime) / 1000) : null;
    } else {
      session.questionsAsked += 1;
    }

    res.json({ reply, isCompleted, retrievedChunks: chunks });

  } catch (err) {
    console.error('[Interview Message Error]', err);
    if (!res.headersSent) {
      res.status(500).json({ error: err.message });
    } else {
      res.write(`data: ${JSON.stringify({ type: 'error', error: err.message })}\n\n`);
      res.end();
    }
  }
});

// ── STT: transcribe audio blob ───────────────────────────────────────────────
app.post('/api/interview/transcribe', requireAuth, audioUpload.single('audio'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No audio file provided' });

  try {
    const transcript = await transcribeAudio(req.file.path);
    // Clean up temp file
    fs.unlink(req.file.path, () => {});
    res.json({ transcript });
  } catch (err) {
    console.error('[STT Error]', err);
    // Clean up on error too
    fs.unlink(req.file.path, () => {});
    res.status(500).json({ error: err.message });
  }
});

// ── TTS: synthesize interviewer text ────────────────────────────────────────
app.post('/api/interview/speak', requireAuth, async (req, res) => {
  const { text } = req.body;
  if (!text) return res.status(400).json({ error: 'text is required' });

  try {
    const audioBuffer = await synthesize(text);
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Content-Length', audioBuffer.length);
    res.send(audioBuffer);
  } catch (err) {
    console.error('[TTS Error]', err);
    res.status(500).json({ error: err.message });
  }
});

// ── Evaluation: generate feedback ───────────────────────────────────────────
app.get('/api/interview/evaluate', requireAuth, async (req, res) => {
  const userId = getAuth(req).userId;
  const session = getSession(userId);

  if (session.evaluation) {
    return res.json(session.evaluation);
  }

  const history = getConversationHistory(userId);
  // Relaxed the history length check to allow early termination to evaluate what was submitted
  if (history.length < 2) { 
    return res.status(400).json({ error: 'Interview incomplete' });
  }

  try {
    const evalData = await evaluateInterview(history, session.companyConfig, session.fullResumeText);
    
    // Calculate overall score
    let overallScore = 0;
    if (evalData.criteria) {
      overallScore += (evalData.criteria.technicalKnowledge?.score || 0) * 0.25;
      overallScore += (evalData.criteria.problemSolving?.score || 0) * 0.25;
      overallScore += (evalData.criteria.roleAlignment?.score || 0) * 0.20;
      overallScore += (evalData.criteria.resumeRequirementAlignment?.score || 0) * 0.15;
      overallScore += (evalData.criteria.communicationClarity?.score || 0) * 0.15;
    }
    overallScore = Math.round(overallScore);
    evalData.overallScore = overallScore;

    if (overallScore >= 90) evalData.performanceLabel = 'Exceptional';
    else if (overallScore >= 80) evalData.performanceLabel = 'Strong';
    else if (overallScore >= 70) evalData.performanceLabel = 'Good';
    else if (overallScore >= 60) evalData.performanceLabel = 'Needs Improvement';
    else evalData.performanceLabel = 'Significant Improvement Needed';

    session.evaluation = evalData;
    res.json(evalData);
  } catch (err) {
    console.error('[Evaluation Error]', err);
    res.status(500).json({ error: 'Evaluation failed' });
  }
});

// ── Evaluation: Download PDF ────────────────────────────────────────────────
app.get('/api/interview/report/pdf', requireAuth, (req, res) => {
  const userId = getAuth(req).userId;
  const session = getSession(userId);

  if (!session.evaluation) {
    return res.status(400).json({ error: 'No evaluation available' });
  }

  const evalData = session.evaluation;
  const doc = new PDFDocument({ margin: 50 });

  res.setHeader('Content-Type', 'application/pdf');
  const candidateName = 'Candidate';
  const roleName = session.companyConfig?.role ? session.companyConfig.role.replace(/[^a-z0-9]/gi, '_') : 'General';
  res.setHeader('Content-Disposition', `attachment; filename=Interview_Report_${candidateName}_${roleName}.pdf`);

  doc.pipe(res);

  doc.fontSize(20).text('Interview Performance Report', { align: 'center' }).moveDown();
  doc.fontSize(12).text(`Date: ${new Date().toLocaleDateString()}`);
  doc.text(`Role: ${session.companyConfig?.role || 'General Interview'}`);
  doc.text(`Company: ${session.companyConfig?.companyName || 'Not specified'}`).moveDown(1);

  if (evalData.interviewStats) {
    const stats = evalData.interviewStats;
    let completionText = 'Completed normally';
    if (stats.completionReason === 'manual') completionText = 'Completed Early (Candidate ended interview)';
    else if (stats.completionReason === 'time_expired') completionText = 'Completed Early (Time expired)';

    const mins = Math.floor(stats.durationSeconds / 60);
    const secs = stats.durationSeconds % 60;
    
    doc.fontSize(12).text(`Completion: ${completionText}`);
    doc.text(`Interview Duration: ${mins}m ${secs}s`);
    doc.text(`Questions Answered: ${stats.answersSubmitted}`).moveDown(2);
  }

  doc.fontSize(16).text(`Overall Score: ${evalData.overallScore} / 100 - ${evalData.performanceLabel}`).moveDown();
  doc.fontSize(12).text(evalData.summary).moveDown(2);

  doc.fontSize(14).text('Score Breakdown', { underline: true }).moveDown(0.5);
  for (const [key, crit] of Object.entries(evalData.criteria || {})) {
    doc.fontSize(12).text(`${key}: ${crit.score}/100 (Weight: ${crit.weight}%)`);
    doc.fontSize(10).text(crit.summary).moveDown(0.5);
  }

  doc.moveDown();
  doc.fontSize(14).text('Strengths', { underline: true }).moveDown(0.5);
  (evalData.strengths || []).forEach(s => {
    doc.fontSize(12).text(`• ${s.title}`);
    doc.fontSize(10).text(`  ${s.description}`).moveDown(0.5);
  });

  doc.moveDown();
  doc.fontSize(14).text('Areas for Improvement', { underline: true }).moveDown(0.5);
  (evalData.areasForImprovement || []).forEach(a => {
    doc.fontSize(12).text(`• ${a.title}`);
    doc.fontSize(10).text(`  Why: ${a.description}`);
    doc.fontSize(10).text(`  How: ${a.recommendation}`).moveDown(0.5);
  });

  doc.end();
});

// ── RAG: recommend roles ────────────────────────────────────────────────────
app.get('/api/resume/recommend-roles', requireAuth, async (req, res) => {
  const userId = getAuth(req).userId;
  const session = getSession(userId);

  if (!session.sessionId || !session.fullResumeText) {
    return res.status(400).json({ error: 'Please upload a resume first.' });
  }

  try {
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const MODEL  = process.env.OPENAI_LLM_MODEL || 'gpt-4o-mini';

    const systemPrompt = `You are an expert technical recruiter. 
Analyze the provided resume text and recommend exactly 3 suitable job roles for this candidate.
Return ONLY valid JSON matching this schema:
{
  "roles": [
    {
      "role": "Job Role Title",
      "requiredSkills": ["Skill 1", "Skill 2", "Skill 3"]
    }
  ]
}`;

    const completion = await openai.chat.completions.create({
      model: MODEL,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `Resume:\n${session.fullResumeText}` }
      ],
      temperature: 0.3,
      response_format: { type: "json_object" }
    });

    const result = JSON.parse(completion.choices[0].message.content);
    res.json(result);
  } catch (err) {
    console.error('[Recommend Roles Error]', err);
    res.status(500).json({ error: 'Failed to recommend roles' });
  }
});

// ── Interview: reset session ─────────────────────────────────────────────────
app.post('/api/interview/reset', requireAuth, (req, res) => {
  const userId = getAuth(req).userId;
  resetInterview(userId);
  sessions[userId] = {
    sessionId:     null,
    resumeIndexed: false,
    companyConfig: null,
    fullResumeText: null,
    evaluation: null,
    isCompleted: false,
    duration: null,
    startTime: null,
    completionReason: null,
    actualDuration: null,
    questionsAsked: 0,
    answersSubmitted: 0
  };
  res.json({ success: true });
});

// ── SPA Routing ──────────────────────────────────────────────────────────────
app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'API route not found' });
  }
  res.sendFile(path.join(__dirname, '../client/dist/index.html'));
});

// ── Start server ─────────────────────────────────────────────────────────────
app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🎤  RAATI (Production Ready)`);
  console.log(`    Running at http://0.0.0.0:${PORT}\n`);
  console.log(`    LLM model  : ${process.env.OPENAI_LLM_MODEL || 'gpt-4o-mini'}`);
  console.log(`    Qdrant     : ${process.env.QDRANT_URL}`);
  console.log(`    Collection : ${process.env.QDRANT_COLLECTION}\n`);
});
 
