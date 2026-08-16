import React, { useState } from 'react';
import { PLANS } from '../config/plans';
import { demoSwitchPlan } from '../services/api';

export default function PricingPanel({ userPlan, usageDetails, onPlanUpdated }) {
  const [loadingPlanId, setLoadingPlanId] = useState(null);
  const [message, setMessage] = useState(null);
  const [msgType, setMsgType] = useState('info');

  const currentPlanId = (userPlan?.id || 'free').toLowerCase();

  const handleSelectPlan = async (planId) => {
    if (planId === 'ultimate') {
      setMessage('GPT Realtime is coming soon. Ultimate plan features will become active upon release.');
      setMsgType('info');
      return;
    }

    if (planId === currentPlanId) return;

    setLoadingPlanId(planId);
    setMessage(null);

    try {
      const data = await demoSwitchPlan(planId);
      if (onPlanUpdated) {
        onPlanUpdated(data);
      }
      setMessage(`Successfully switched demo plan to ${data.plan?.name || planId}.`);
      setMsgType('success');
    } catch (err) {
      console.error('[Demo Switch Error]', err);
      setMessage(`Failed to switch plan: ${err.message}`);
      setMsgType('error');
    } finally {
      setLoadingPlanId(null);
    }
  };

  const formatVoiceLimit = (seconds) => {
    if (!seconds || seconds <= 0) return '0 minutes';
    const mins = Math.floor(seconds / 60);
    return `${mins} minutes / day`;
  };

  const voiceSecondsUsed = usageDetails?.usage?.voice_seconds || 0;
  const currentPlanConfig = PLANS[currentPlanId] || PLANS.free;
  const limitSeconds = currentPlanConfig.dailyVoiceSeconds || 0;
  const voiceUsagePercent = limitSeconds > 0 ? Math.min(100, Math.round((voiceSecondsUsed / limitSeconds) * 100)) : 0;

  return (
    <div className="w-full max-w-6xl mx-auto pb-16 pt-2">
      {/* Top Demo System Notice */}
      <div className="glass-card-dark border border-amber-500/20 bg-amber-500/5 p-4 rounded-2xl mb-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="text-xl">⚡</span>
          <div>
            <h3 className="text-xs font-bold text-amber-400 uppercase tracking-widest">Demo Entitlement & Plan System</h3>
            <p className="text-xs text-zinc-400">
              Demonstration subscription system. No real payment processing or credit cards required.
            </p>
          </div>
        </div>
        <div className="text-[11px] font-mono font-bold bg-amber-500/10 text-amber-300 px-3 py-1.5 rounded-full border border-amber-500/20 shrink-0">
          PROTOTYPE MONETIZATION
        </div>
      </div>

      {/* Header */}
      <div className="text-center mb-12">
        <h1 className="font-hero text-3xl sm:text-4xl text-white mb-3">
          Product Plans & Entitlements
        </h1>
        <p className="text-zinc-400 text-sm max-w-xl mx-auto">
          Choose a demo subscription plan to experience Text Mode, Voice Mode with Whisper & TTS, or preview future GPT Realtime capabilities.
        </p>

        {/* Current Plan & Daily Voice Usage Card */}
        <div className="mt-6 inline-flex flex-col sm:flex-row items-center gap-4 bg-white/5 border border-white/10 rounded-2xl px-6 py-3 text-left">
          <div>
            <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">Active Plan</div>
            <div className="text-sm font-bold text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              {currentPlanConfig.name} ({currentPlanConfig.badge})
            </div>
          </div>
          <div className="hidden sm:block w-[1px] h-8 bg-white/10"></div>
          <div>
            <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">Today's Voice Usage</div>
            <div className="text-sm font-bold text-zinc-300 font-mono">
              {limitSeconds > 0 ? `${voiceSecondsUsed}s / ${limitSeconds}s used` : 'Voice disabled on Free'}
            </div>
          </div>
        </div>
      </div>

      {message && (
        <div className={`max-w-xl mx-auto mb-8 p-4 rounded-xl text-sm font-medium text-center ${
          msgType === 'success' ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400' :
          msgType === 'error' ? 'bg-red-500/10 border border-red-500/20 text-red-400' :
          'bg-primary/10 border border-primary/20 text-primary'
        }`}>
          {message}
        </div>
      )}

      {/* Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
        {Object.values(PLANS).map((plan) => {
          const isCurrent = plan.id === currentPlanId;
          const isUltimate = plan.id === ultimateKey;

          return (
            <div 
              key={plan.id}
              className={`glass-card-dark rounded-3xl p-6 flex flex-col justify-between border transition-all duration-300 relative ${
                isCurrent 
                  ? 'border-primary shadow-[0_0_30px_rgba(139,92,246,0.2)] bg-primary/5' 
                  : 'border-white/10 hover:border-white/20'
              }`}
            >
              {isCurrent && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-white text-[10px] font-bold font-mono uppercase tracking-widest px-3 py-1 rounded-full border border-white/20 shadow-md">
                  Current Plan
                </div>
              )}

              <div>
                <div className="flex justify-between items-start mb-3">
                  <h3 className="font-bold text-lg text-white">{plan.name}</h3>
                  <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                    plan.id === 'ultimate' 
                      ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' 
                      : plan.id === 'pro' 
                      ? 'bg-primary/10 text-primary border-primary/20' 
                      : 'bg-white/5 text-zinc-400 border-white/10'
                  }`}>
                    {plan.badge}
                  </span>
                </div>

                <div className="mb-4">
                  <span className="text-3xl font-extrabold text-white">{plan.price}</span>
                  <span className="text-xs text-zinc-500 ml-1">/ {plan.billingPeriod}</span>
                </div>

                <p className="text-xs text-zinc-400 mb-6 leading-relaxed min-h-[36px]">
                  {plan.tagline}
                </p>

                <div className="border-t border-white/10 pt-4 mb-6">
                  <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest mb-3">Capabilities</div>
                  <ul className="flex flex-col gap-2.5 text-xs text-zinc-300">
                    <li className="flex items-center gap-2">
                      <span className="text-emerald-400 font-bold">✓</span>
                      <span>Text Mode: Enabled</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className={plan.voiceMode ? 'text-emerald-400 font-bold' : 'text-zinc-600'}>
                        {plan.voiceMode ? '✓' : '✕'}
                      </span>
                      <span className={plan.voiceMode ? 'text-zinc-300' : 'text-zinc-500 line-through'}>
                        Voice Mode: {plan.voiceMode ? formatVoiceLimit(plan.dailyVoiceSeconds) : 'Disabled'}
                      </span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className={plan.realtime ? 'text-amber-400 font-bold' : 'text-zinc-600'}>
                        {plan.realtime ? '⚡' : '✕'}
                      </span>
                      <span className={plan.realtime ? 'text-amber-300 font-bold' : 'text-zinc-500'}>
                        GPT Realtime: {plan.realtime ? 'Enabled' : 'Disabled'}
                      </span>
                    </li>
                  </ul>
                </div>

                <div className="border-t border-white/10 pt-4 mb-6">
                  <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest mb-3 font-semibold">Included Features</div>
                  <ul className="flex flex-col gap-2 text-[11px] text-zinc-400">
                    {plan.features.map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-zinc-500">•</span>
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-4 border-t border-white/10 mt-auto">
                <button
                  type="button"
                  disabled={isCurrent || loadingPlanId === plan.id}
                  onClick={() => handleSelectPlan(plan.id)}
                  className={`interactive w-full py-3 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    isCurrent
                      ? 'bg-white/10 text-white border border-white/20 cursor-default opacity-80'
                      : plan.id === 'ultimate'
                      ? 'bg-white/5 border border-white/10 text-zinc-400 hover:bg-white/10 hover:text-white'
                      : 'bg-primary hover:bg-primary/90 text-white hover:shadow-[0_0_15px_rgba(139,92,246,0.4)]'
                  }`}
                >
                  {loadingPlanId === plan.id ? (
                    <span className="flex items-center justify-center gap-2">
                      <svg className="animate-spin h-3.5 w-3.5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Updating...
                    </span>
                  ) : isCurrent ? (
                    'Active Plan'
                  ) : plan.id === 'ultimate' ? (
                    'Coming Soon'
                  ) : (
                    `Switch to ${plan.name} (Demo)`
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const ultimateKey = 'ultimate';
