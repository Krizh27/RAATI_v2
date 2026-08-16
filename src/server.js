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
import { chat, initiateInterview, resetInterview, getHistoryLength, getConversationHistory } from './interview.js';
import { transcribeAudio } from './stt.js';
import { synthesize } from './tts.js';
import { evaluateInterview } from './evaluator.js';
import historyRouter from './api/history.js';
import { getUserPlan, setUserPlan, getUserUsage, canUseVoice, recordVoiceUsage, recordTextUsage } from './services/entitlementService.js';
import { PLANS } from './config/plans.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ── App ─────────────────────────────────────────────────────────────────────
const app = express();
const PORT = process.env.PORT || 5000;

// Set up audio storage directory
const audioUploadsDir = path.join(__dirname, '../uploads/audio');
if (!fs.existsSync(audioUploadsDir)) {
  fs.mkdirSync(audioUploadsDir, { recursive: true });
}

// Multer storage configuration for audio files
const audioStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, audioUploadsDir),
  filename: (req, file, cb) => {
    const ext = file.originalname.split('.').pop() || 'webm';
    cb(null, `rec_${Date.now()}_${Math.random().toString(36).substring(7)}.${ext}`);
  }
});
const audioUpload = multer({ storage: audioStorage });

// ── In-Memory Session Store ──────────────────────────────────────────────────
// Maps userId -> session object
const userSessions = new Map();

function getSession(userId) {
  if (!userSessions.has(userId)) {
    userSessions.set(userId, {
      sessionId: null,
      resumeIndexed: false,
      companyConfig: null,
      fullResumeText: '',
      duration: null,
      startTime: null,
      isCompleted: false,
      completionReason: null,
      actualDuration: null,
      questionsAsked: 0,
      answersSubmitted: 0,
      evaluation: null
    });
  }
  return userSessions.get(userId);
}

// ── App Middleware ───────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(clerkMiddleware());

// Enable CORS Preflight for all routes
app.options('*', cors());

// Attach History API routes
app.use('/api/history', historyRouter);

// Standard auth enforcement helper
const requireAuth = (req, res, next) => {
  const auth = getAuth(req);
  if (!auth.userId) {
    return res.status(401).json({ error: 'Unauthorized: Authentication required.' });
  }
  next();
};

// Multer storage for PDF resume uploads
const upload = multer({
  dest: 'uploads/',
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB max
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('INVALID_FILE: Only PDF files are allowed.'));
    }
  }
});

// Serve frontend static files in production
app.use(express.static(path.join(__dirname, '../client/dist')));

// ── Resume Upload API ────────────────────────────────────────────────────────
app.post('/api/resume/upload', requireAuth, (req, res, next) => {
  upload.single('resume')(req, res, (err) => {
    if (err) {
      if (err.message.includes('INVALID_FILE')) {
        return res.status(400).json({ error: 'Please upload a PDF resume.', code: 'INVALID_FILE' });
      }
      return res.status(400).json({ error: err.message, code: 'UPLOAD_FAILED' });
    }
    next();
  });
}, async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No resume file uploaded.', code: 'NO_FILE' });
  }

  const filePath = req.file.path;
  const userId = getAuth(req).userId;

  try {
    const dataBuffer = fs.readFileSync(filePath);
    let parsedPdf;
    try {
      parsedPdf = await pdfParse(dataBuffer);
    } catch (e) {
      fs.unlink(filePath, () => {});
      return res.status(400).json({ error: 'Could not read PDF. Please upload a valid text-based PDF.', code: 'PDF_READ_ERROR' });
    }

    const rawText = parsedPdf.text ? parsedPdf.text.trim() : '';

    if (!rawText || rawText.length < 50) {
      fs.unlink(filePath, () => {});
      return res.status(400).json({ 
        error: 'PDF contains insufficient readable text. Please upload a non-scanned, text-based PDF.', 
        code: 'PDF_READ_ERROR' 
      });
    }

    // Heuristic check to verify document is a candidate resume
    const resumeKeywords = ['experience', 'education', 'skills', 'projects', 'summary', 'work', 'university', 'college', 'employment', 'responsibilities', 'developer', 'engineer', 'curriculum', 'vitae', 'resume', 'contact', 'phone', 'email'];
    const lowerText = rawText.toLowerCase();
    const matchCount = resumeKeywords.filter(kw => lowerText.includes(kw)).length;

    if (matchCount < 2) {
      fs.unlink(filePath, () => {});
      return res.status(400).json({ 
        error: 'This document does not appear to be a candidate resume/CV. Please upload a valid resume.', 
        code: 'NOT_RESUME' 
      });
    }

    // Generate a unique session ID for this resume indexing session
    const sessionId = `session_${userId}_${Date.now()}`;

    // Process & index the resume
    const indexResult = await indexResume(filePath, sessionId, userId);
    
    // Cleanup temporary uploaded file
    fs.unlink(filePath, () => {});

    // Update Session
    const session = getSession(userId);
    session.sessionId = sessionId;
    session.resumeIndexed = true;
    session.fullResumeText = indexResult.fullText;

    console.log(`[Server] Resume indexed successfully for user ${userId}. Session ID: ${sessionId}`);

    res.json({
      success: true,
      sessionId,
      message: 'Resume verified and indexed successfully.'
    });

  } catch (err) {
    fs.unlink(filePath, () => {});
    console.error('[Resume Upload Error]', err);
    res.status(500).json({ error: err.message || 'Server failed to process resume.', code: 'SERVER_ERROR' });
  }
});

// ── RAG Test Endpoint ────────────────────────────────────────────────────────
app.post('/api/rag/test', requireAuth, async (req, res) => {
  const { question } = req.body;
  if (!question) return res.status(400).json({ error: 'question is required' });

  const userId = getAuth(req).userId;
  const session = getSession(userId);

  if (!session.sessionId || !session.resumeIndexed) {
    return res.status(400).json({ error: 'No indexed resume found. Please upload a resume first.' });
  }

  try {
    const retrievedChunks = await retrieveChunks(question, session.sessionId, userId);
    
    let contextBlock = 'No relevant context found.';
    if (retrievedChunks.length > 0) {
      contextBlock = retrievedChunks.map((c, i) => `[Chunk ${i+1} | Score: ${c.score.toFixed(3)}]:\n${c.text}`).join('\n\n');
    }

    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const response = await openai.chat.completions.create({
      model: process.env.OPENAI_LLM_MODEL || 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'You are a resume analysis assistant. Answer ONLY using the provided resume context. If the answer is not in the context, say "Information not found in resume."'
        },
        {
          role: 'user',
          content: `RESUME CONTEXT:\n${contextBlock}\n\nQUESTION: ${question}`
        }
      ],
      temperature: 0.2
    });

    const answer = response.choices[0]?.message?.content || 'No response generated.';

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

app.post('/api/interview/start', requireAuth, async (req, res) => {
  const { durationMinutes } = req.body;
  const parsedDuration = parseInt(durationMinutes, 10);
  if (isNaN(parsedDuration) || parsedDuration < 1 || parsedDuration > 30) {
    return res.status(400).json({ error: 'Duration must be between 1 and 30 minutes.' });
  }

  const userId = getAuth(req).userId;
  const session = getSession(userId);

  session.duration = parsedDuration * 60; // store in seconds
  session.startTime = Date.now();
  session.isCompleted = false;
  session.completionReason = null;
  session.actualDuration = null;
  session.questionsAsked = 1;
  session.answersSubmitted = 0;
  session.evaluation = null;

  // Retrieve initial resume context for the AI opening question
  let retrievedChunks = [];
  if (session.sessionId && session.resumeIndexed) {
    try {
      retrievedChunks = await retrieveChunks("candidate overview experience technical background skills projects", session.sessionId, userId);
    } catch (e) {
      console.error('[Start Interview RAG Error]', e);
    }
  }

  try {
    const openingText = await initiateInterview(retrievedChunks, session.companyConfig, userId);
    console.log(`[Server] Interview started for ${parsedDuration} minutes.`);
    res.json({ success: true, reply: openingText });
  } catch (err) {
    console.error('[Start Interview Error]', err);
    res.status(500).json({ error: 'Failed to initiate interview' });
  }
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

// ── User Plan & Entitlements API ──────────────────────────────────────────────
app.get('/api/user/plan', requireAuth, async (req, res) => {
  try {
    const userId = getAuth(req).userId;
    const usageDetails = await getUserUsage(userId);
    res.json({ success: true, ...usageDetails, allPlans: PLANS });
  } catch (err) {
    console.error('[User Plan Error]', err);
    res.status(500).json({ error: 'Failed to fetch user plan details' });
  }
});

app.post('/api/user/demo-switch-plan', requireAuth, async (req, res) => {
  try {
    const { planId } = req.body;
    const userId = getAuth(req).userId;
    if (!planId || !PLANS[planId.toLowerCase()]) {
      return res.status(400).json({ error: 'Invalid plan specified for demo switch.' });
    }
    const updatedPlan = await setUserPlan(userId, planId.toLowerCase());
    const usageDetails = await getUserUsage(userId);
    console.log(`[Server] User ${userId} switched demo plan to ${updatedPlan.name}`);
    res.json({ success: true, plan: updatedPlan, ...usageDetails, allPlans: PLANS });
  } catch (err) {
    console.error('[Switch Plan Error]', err);
    res.status(500).json({ error: 'Failed to switch demo plan' });
  }
});

app.post('/api/user/realtime-check', requireAuth, async (req, res) => {
  const userId = getAuth(req).userId;
  const plan = await getUserPlan(userId);
  if (plan.realtime) {
    return res.status(200).json({ status: 'coming_soon', message: 'GPT Realtime is coming soon.' });
  }
  return res.status(403).json({ status: 'not_entitled', message: 'GPT Realtime requires the Ultimate plan.' });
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
    await recordTextUsage(userId);
    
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
  const userId = getAuth(req).userId;
  
  // STRICT PLAN & DAILY USAGE CHECK BEFORE CALLING WHISPER STT
  const voiceCheck = await canUseVoice(userId);
  if (!voiceCheck.allowed) {
    if (req.file) fs.unlink(req.file.path, () => {});
    console.warn(`[STT Rejected] User ${userId} voice limit reached or disabled on plan ${voiceCheck.plan.name}`);
    return res.status(403).json({ 
      error: voiceCheck.reason, 
      code: voiceCheck.code, 
      plan: voiceCheck.plan,
      remainingSeconds: voiceCheck.remainingSeconds
    });
  }

  if (!req.file) return res.status(400).json({ error: 'No audio file provided' });

  try {
    const transcript = await transcribeAudio(req.file.path);
    fs.unlink(req.file.path, () => {});
    
    await recordVoiceUsage(userId, 5);
    res.json({ transcript });
  } catch (err) {
    console.error('[STT Error]', err);
    fs.unlink(req.file.path, () => {});
    res.status(500).json({ error: err.message });
  }
});

// ── TTS: synthesize interviewer text ────────────────────────────────────────
app.post('/api/interview/speak', requireAuth, async (req, res) => {
  const { text } = req.body;
  if (!text) return res.status(400).json({ error: 'text is required' });

  const userId = getAuth(req).userId;

  // STRICT PLAN & DAILY USAGE CHECK BEFORE CALLING OPENAI TTS
  const voiceCheck = await canUseVoice(userId);
  if (!voiceCheck.allowed) {
    console.warn(`[TTS Rejected] User ${userId} voice limit reached or disabled on plan ${voiceCheck.plan.name}`);
    return res.status(403).json({ 
      error: voiceCheck.reason, 
      code: voiceCheck.code, 
      plan: voiceCheck.plan,
      remainingSeconds: voiceCheck.remainingSeconds
    });
  }

  try {
    const audioBuffer = await synthesize(text);
    
    const wordCount = text.trim().split(/\s+/).length;
    const estimatedSeconds = Math.max(3, Math.ceil(wordCount / 2.5));
    await recordVoiceUsage(userId, estimatedSeconds);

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
 
