export const PLANS = {
  free: {
    id: 'free',
    name: 'Free',
    label: 'FREE',
    badge: 'Standard',
    price: '₹0',
    billingPeriod: 'forever',
    textMode: true,
    voiceMode: false,
    dailyVoiceSeconds: 0,
    maxInterviewMinutes: 15,
    realtime: false,
    tagline: 'Essential text-based mock interviews with resume grounding.',
    features: [
      'Text Mode Mock Interviews',
      'Resume Parsing & RAG Grounding',
      'Company Role Customization',
      'Detailed Evaluation Reports',
      'Interview History'
    ],
    limitations: [
      'Voice Mode disabled',
      'GPT Realtime disabled'
    ]
  },
  voice_free: {
    id: 'voice_free',
    name: 'Voice Free',
    label: 'VOICE FREE',
    badge: 'Demo / Freemium',
    price: '₹0',
    billingPeriod: 'freemium',
    textMode: true,
    voiceMode: true,
    dailyVoiceSeconds: 300, // 5 minutes (300 seconds) per day
    maxInterviewMinutes: 15,
    realtime: false,
    tagline: 'Experience voice interviews powered by Whisper STT & OpenAI TTS.',
    features: [
      'Everything in Free',
      'Voice Mode Interviews (Whisper + TTS)',
      '5 Minutes Daily Voice Allowance',
      'Real-time Audio Synthesis',
      'Full Feedback & Performance Analysis'
    ],
    limitations: [
      '5 minutes daily voice limit',
      'GPT Realtime disabled'
    ]
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    label: 'PRO',
    badge: 'Demo Plan',
    price: '₹999',
    billingPeriod: 'month (demo)',
    textMode: true,
    voiceMode: true,
    dailyVoiceSeconds: 1800, // 30 minutes (1800 seconds) per day
    maxInterviewMinutes: 30,
    realtime: false,
    tagline: 'Extended daily voice limits and custom interview scenarios.',
    features: [
      'Everything in Voice Free',
      'Higher Daily Voice Limits (30 mins/day)',
      'Longer Interview Durations (Up to 30 mins)',
      'Advanced Custom Role Scenarios',
      'Priority AI Evaluation'
    ],
    limitations: [
      'GPT Realtime disabled'
    ]
  },
  ultimate: {
    id: 'ultimate',
    name: 'Ultimate',
    label: 'ULTIMATE',
    badge: 'Coming Soon',
    price: '₹2,499',
    billingPeriod: 'month (demo)',
    textMode: true,
    voiceMode: true,
    dailyVoiceSeconds: 7200, // 120 minutes (7200 seconds) per day
    maxInterviewMinutes: 30,
    realtime: true,
    tagline: 'Ultra-low latency speech conversation with GPT Realtime Engine.',
    features: [
      'Everything in Pro',
      'Highest Daily Voice Allowance (120 mins/day)',
      'GPT Realtime Engine (Ultra-low latency)',
      'Full Conversational Audio Stream',
      'VIP Career Analytics'
    ],
    limitations: []
  }
};

export function getPlanConfig(planId) {
  const normalized = (planId || 'free').toLowerCase();
  return PLANS[normalized] || PLANS.free;
}
