import { getUser, updateUserPlan } from '../db/repositories/userRepository.js';
import { getDailyUsage, recordUsage } from '../db/repositories/usageRepository.js';
import { getPlanConfig } from '../config/plans.js';

// In-memory fallback cache to ensure robustness if DB connection has network latency
const memoryUserPlans = new Map();
const memoryDailyUsage = new Map();

function getTodayKey() {
  return new Date().toISOString().split('T')[0];
}

/**
 * Fetch current user plan configuration object.
 */
export async function getUserPlan(userId) {
  if (!userId) return getPlanConfig('free');
  
  let planId = 'free';
  try {
    const user = await getUser(userId);
    if (user && user.plan) {
      planId = user.plan;
    }
  } catch (err) {
    console.warn(`[Entitlement] DB fetch error for user ${userId}, using cached plan:`, err.message);
    planId = memoryUserPlans.get(userId) || 'free';
  }
  
  memoryUserPlans.set(userId, planId);
  return getPlanConfig(planId);
}

/**
 * Switch demo subscription plan for user (backend-controlled logic).
 */
export async function setUserPlan(userId, planId) {
  const planConfig = getPlanConfig(planId);
  const normalizedPlanId = planConfig.id;
  
  memoryUserPlans.set(userId, normalizedPlanId);
  
  try {
    await updateUserPlan(userId, normalizedPlanId);
  } catch (err) {
    console.error(`[Entitlement] Failed to persist plan switch in DB for ${userId}:`, err.message);
  }
  
  return planConfig;
}

/**
 * Get user usage breakdown for today.
 */
export async function getUserUsage(userId) {
  const plan = await getUserPlan(userId);
  const today = getTodayKey();
  
  let usage = { text_interviews: 0, voice_interviews: 0, voice_seconds: 0 };
  try {
    const dbUsage = await getDailyUsage(userId, today);
    if (dbUsage) {
      usage = {
        text_interviews: parseInt(dbUsage.text_interviews || 0, 10),
        voice_interviews: parseInt(dbUsage.voice_interviews || 0, 10),
        voice_seconds: parseInt(dbUsage.voice_seconds || 0, 10),
      };
    }
  } catch (err) {
    console.warn(`[Entitlement] DB usage read error for ${userId}:`, err.message);
    const memKey = `${userId}_${today}`;
    usage = memoryDailyUsage.get(memKey) || usage;
  }
  
  const remainingSeconds = Math.max(0, plan.dailyVoiceSeconds - usage.voice_seconds);

  return {
    plan,
    usageDate: today,
    usage,
    remainingVoiceSeconds: remainingSeconds
  };
}

/**
 * Check if the user is authorized to perform a voice action.
 */
export async function canUseVoice(userId) {
  const plan = await getUserPlan(userId);
  
  if (!plan.voiceMode) {
    return {
      allowed: false,
      code: 'VOICE_MODE_DISABLED',
      reason: 'Voice interviews are available on the Voice Free demo plan.',
      plan,
      usedSeconds: 0,
      limitSeconds: 0,
      remainingSeconds: 0
    };
  }
  
  const { usage, remainingVoiceSeconds } = await getUserUsage(userId);
  
  if (remainingVoiceSeconds <= 0) {
    return {
      allowed: false,
      code: 'VOICE_LIMIT_EXCEEDED',
      reason: 'Your daily voice interview limit has been reached.',
      plan,
      usedSeconds: usage.voice_seconds,
      limitSeconds: plan.dailyVoiceSeconds,
      remainingSeconds: 0
    };
  }
  
  return {
    allowed: true,
    plan,
    usedSeconds: usage.voice_seconds,
    limitSeconds: plan.dailyVoiceSeconds,
    remainingSeconds: remainingVoiceSeconds
  };
}

/**
 * Record actual consumed voice seconds for the user today.
 */
export async function recordVoiceUsage(userId, seconds) {
  const consumed = Math.max(1, Math.round(seconds || 1));
  const today = getTodayKey();
  const memKey = `${userId}_${today}`;
  
  const current = memoryDailyUsage.get(memKey) || { text_interviews: 0, voice_interviews: 0, voice_seconds: 0 };
  current.voice_seconds += consumed;
  current.voice_interviews += 1;
  memoryDailyUsage.set(memKey, current);

  try {
    await recordUsage(userId, 'voice_seconds', consumed);
    await recordUsage(userId, 'voice', 1);
  } catch (err) {
    console.error(`[Entitlement] DB record voice usage error for ${userId}:`, err.message);
  }
}

/**
 * Record text interview usage.
 */
export async function recordTextUsage(userId) {
  const today = getTodayKey();
  const memKey = `${userId}_${today}`;
  
  const current = memoryDailyUsage.get(memKey) || { text_interviews: 0, voice_interviews: 0, voice_seconds: 0 };
  current.text_interviews += 1;
  memoryDailyUsage.set(memKey, current);

  try {
    await recordUsage(userId, 'text', 1);
  } catch (err) {
    console.error(`[Entitlement] DB record text usage error for ${userId}:`, err.message);
  }
}
