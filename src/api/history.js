import express from 'express';
import { getAuth } from '@clerk/express';
import { createInterview, getInterview, getInterviewsByUser, updateInterview } from '../db/repositories/interviewRepository.js';
import { saveMessage, getMessagesByInterview } from '../db/repositories/messageRepository.js';
import { saveEvaluation, saveSkillAssessments, getEvaluation } from '../db/repositories/evaluationRepository.js';
import { recordUsage, getDailyUsage } from '../db/repositories/usageRepository.js';

const router = express.Router();

// Mock auth middleware removed - now using requireAuth() from @clerk/express in server.js


// ── Interviews ───────────────────────────────────────────────────────────────
router.post('/interviews', async (req, res) => {
  try {
    const { resumeId, role, interviewMode, configuredDurationSeconds } = req.body;
    const interview = await createInterview({
      clerkUserId: getAuth(req).userId,
      resumeId,
      role,
      interviewMode,
      configuredDurationSeconds
    });
    res.json(interview);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/interviews', async (req, res) => {
  try {
    const interviews = await getInterviewsByUser(getAuth(req).userId);
    res.json(interviews);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/interviews/:id', async (req, res) => {
  try {
    const interview = await getInterview(req.params.id);
    if (!interview || interview.clerk_user_id !== getAuth(req).userId) {
      return res.status(404).json({ error: 'Interview not found' });
    }
    res.json(interview);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ── Messages ─────────────────────────────────────────────────────────────────
router.post('/interviews/:id/messages', async (req, res) => {
  try {
    const { role, content, sequenceNumber } = req.body;
    const message = await saveMessage({
      interviewId: req.params.id,
      role,
      content,
      sequenceNumber
    });
    res.json(message);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/interviews/:id/messages', async (req, res) => {
  try {
    const messages = await getMessagesByInterview(req.params.id);
    res.json(messages);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ── Evaluations ──────────────────────────────────────────────────────────────
router.post('/evaluations', async (req, res) => {
  try {
    const { interviewId, evaluationData, skillAssessments } = req.body;
    
    // Validate ownership
    const interview = await getInterview(interviewId);
    if (!interview || interview.clerk_user_id !== getAuth(req).userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const savedEval = await saveEvaluation(interviewId, evaluationData);
    const savedSkills = await saveSkillAssessments(interviewId, skillAssessments || []);
    
    // Update interview status
    await updateInterview(interviewId, { 
      status: 'completed',
      overall_score: evaluationData.overall_score,
      completed_at: new Date().toISOString()
    });

    res.json({ evaluation: savedEval, skillAssessments: savedSkills });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/evaluations/:interviewId', async (req, res) => {
  try {
    const interviewId = req.params.interviewId;
    const interview = await getInterview(interviewId);
    if (!interview || interview.clerk_user_id !== getAuth(req).userId) {
      return res.status(404).json({ error: 'Not found' });
    }
    
    const evaluation = await getEvaluation(interviewId);
    res.json(evaluation);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ── Usage ────────────────────────────────────────────────────────────────────
router.post('/usage', async (req, res) => {
  try {
    const { type, incrementValue } = req.body; // type: 'text', 'voice', 'voice_seconds'
    const usage = await recordUsage(getAuth(req).userId, type, incrementValue);
    res.json(usage);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
