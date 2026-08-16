import React, { useRef, useEffect, useState } from 'react';
import Conversation from './Conversation';
import ResponseInput from './ResponseInput';
import InterviewModeToggle from './InterviewModeToggle';
import { endInterview, generateEvaluation, demoSwitchPlan } from '../services/api';

export default function InterviewPanel({
  interviewActive,
  isBusy,
  messages,
  mode,
  setMode,
  durationMinutes,
  setDurationMinutes,
  onStart,
  onReset,
  onSendText,
  ttsUrl,
  isInterviewCompleted,
  setIsInterviewCompleted,
  onViewFeedback,
  setLatestEvaluation,
  setInterviewCount,
  resumeIndexed,
  setView,
  userPlanDetails,
  onRefreshPlan
}) {
  const audioRef = useRef(null);
  const [draftText, setDraftText] = useState('');
  
  // Timer and Ending state
  const [timeLeft, setTimeLeft] = useState(durationMinutes * 60);
  const [showEndConfirm, setShowEndConfirm] = useState(false);
  const timerIntervalRef = useRef(null);
  
  // Custom duration input state
  const [customVal, setCustomVal] = useState('');
  const [isCustom, setIsCustom] = useState(false);
  
  // Modals state
  const [showNoResumeModal, setShowNoResumeModal] = useState(false);
  const [showVoiceGatedModal, setShowVoiceGatedModal] = useState(false);
  const [showVoiceLimitModal, setShowVoiceLimitModal] = useState(false);
  const [switchingPlan, setSwitchingPlan] = useState(false);

  useEffect(() => {
    if (ttsUrl && audioRef.current) {
      audioRef.current.src = ttsUrl;
      audioRef.current.play().catch(e => console.error('Audio playback failed', e));
    }
  }, [ttsUrl]);

  useEffect(() => {
    if (mode === 'text' && audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  }, [mode]);

  useEffect(() => {
    if (interviewActive && !isInterviewCompleted && !showEndConfirm) {
      timerIntervalRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            clearInterval(timerIntervalRef.current);
            handleTimeExpired();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      clearInterval(timerIntervalRef.current);
    }
    return () => clearInterval(timerIntervalRef.current);
  }, [interviewActive, isInterviewCompleted, showEndConfirm]);

  useEffect(() => {
    if (!interviewActive) {
      setTimeLeft(durationMinutes * 60);
      setDraftText('');
      setShowEndConfirm(false);
    }
  }, [interviewActive, durationMinutes]);

  const fetchAndSaveEvaluation = async () => {
    try {
      const evalData = await generateEvaluation();
      setLatestEvaluation(evalData);
      setInterviewCount(prev => prev + 1);
    } catch (e) {
      console.error('Failed to fetch evaluation', e);
    }
  };

  const handleTimeExpired = async () => {
    try {
      await endInterview('time_expired');
      setIsInterviewCompleted(true);
      await fetchAndSaveEvaluation();
    } catch (e) {
      console.error(e);
    }
  };

  const handleManualEnd = async () => {
    try {
      await endInterview('manual');
      setShowEndConfirm(false);
      setIsInterviewCompleted(true);
      await fetchAndSaveEvaluation();
      setTimeout(() => onViewFeedback(), 500);
    } catch (e) {
      console.error(e);
    }
  };

  const handleManualEndWithSubmit = async () => {
    if (draftText.trim()) {
      onSendText(draftText.trim());
      setDraftText('');
    }
    await handleManualEnd();
  };

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleDurationSelect = (min) => {
    if (min === 'custom') {
      setIsCustom(true);
    } else {
      setIsCustom(false);
      setDurationMinutes(min);
      setCustomVal('');
    }
  };

  const handleModeChange = (newMode) => {
    if (newMode === 'voice') {
      const plan = userPlanDetails?.plan;
      if (plan && !plan.voiceMode) {
        setShowVoiceGatedModal(true);
        return;
      }
      if (userPlanDetails?.remainingVoiceSeconds <= 0) {
        setShowVoiceLimitModal(true);
        return;
      }
    }
    setMode(newMode);
  };

  const handleStartClick = () => {
    if (!resumeIndexed) {
      setShowNoResumeModal(true);
      return;
    }

    if (mode === 'voice') {
      const plan = userPlanDetails?.plan;
      if (plan && !plan.voiceMode) {
        setShowVoiceGatedModal(true);
        return;
      }
      if (userPlanDetails?.remainingVoiceSeconds <= 0) {
        setShowVoiceLimitModal(true);
        return;
      }
    }

    onStart();
  };

  const handleUpgradeToVoiceFree = async () => {
    setSwitchingPlan(true);
    try {
      await demoSwitchPlan('voice_free');
      if (onRefreshPlan) await onRefreshPlan();
      setShowVoiceGatedModal(false);
      setMode('voice');
    } catch (e) {
      console.error('Failed to switch plan to voice_free:', e);
    } finally {
      setSwitchingPlan(false);
    }
  };

  const handleUpgradeToPro = async () => {
    setSwitchingPlan(true);
    try {
      await demoSwitchPlan('pro');
      if (onRefreshPlan) await onRefreshPlan();
      setShowVoiceLimitModal(false);
      setMode('voice');
    } catch (e) {
      console.error('Failed to switch plan to pro:', e);
    } finally {
      setSwitchingPlan(false);
    }
  };

  const handleCustomDurationChange = (e) => {
    const raw = e.target.value;
    setCustomVal(raw);
    const val = parseInt(raw, 10);
    if (!isNaN(val)) {
      const clamped = Math.min(Math.max(val, 1), 30);
      setDurationMinutes(clamped);
    }
  };

  const handleCustomBlur = () => {
    let val = parseInt(customVal, 10);
    if (isNaN(val) || val < 1) val = 1;
    if (val > 30) val = 30;
    setCustomVal(val.toString());
    setDurationMinutes(val);
  };

  // Progress logic
  const totalQuestionsEstimate = 10;
  const currentQuestionApprox = Math.min(Math.ceil(messages.length / 2), totalQuestionsEstimate);
  const progressPercent = Math.min((currentQuestionApprox / totalQuestionsEstimate) * 100, 100);

  return (
    <section className="flex flex-col min-h-full max-w-5xl mx-auto w-full relative pb-4 gap-3">
      {/* VOICE GATED MODAL (FREE USER SELECTS VOICE) */}
      {showVoiceGatedModal && (
        <div className="absolute inset-0 z-[100] flex items-center justify-center bg-black/85 backdrop-blur-md rounded-3xl transition-all">
          <div className="glass-card-dark border border-primary/30 rounded-3xl p-8 max-w-md w-full text-center shadow-[0_20px_60px_rgba(139,92,246,0.3)]">
            <div className="w-16 h-16 bg-primary/20 text-primary rounded-full flex items-center justify-center mx-auto mb-5 text-3xl font-bold shadow-[0_0_20px_rgba(139,92,246,0.4)]">
              🎙
            </div>
            <h3 className="text-2xl font-extrabold text-white mb-2">Voice Mode Demo Plan Required</h3>
            <p className="text-zinc-400 text-sm mb-6 leading-relaxed">
              Voice interviews are available on the <strong>Voice Free</strong> demo plan. Upgrade for free to test Whisper STT and TTS voice capabilities.
            </p>
            <div className="flex flex-col gap-3">
              <button 
                onClick={handleUpgradeToVoiceFree}
                disabled={switchingPlan}
                className="interactive w-full bg-gradient-to-r from-primary to-secondary text-white py-3.5 px-4 rounded-full font-bold hover:scale-105 transition-all shadow-[0_0_20px_rgba(139,92,246,0.4)] disabled:opacity-50"
              >
                {switchingPlan ? 'Activating Voice Free...' : 'Try Voice Free (Demo)'}
              </button>
              <button 
                onClick={() => { setShowVoiceGatedModal(false); setView('pricing'); }}
                className="interactive w-full bg-white/5 border border-white/10 text-white py-3 px-4 rounded-full font-bold hover:bg-white/10 transition-colors text-xs"
              >
                View Plans & Entitlements
              </button>
              <button 
                onClick={() => { setShowVoiceGatedModal(false); setMode('text'); }}
                className="interactive text-zinc-400 hover:text-white text-xs py-2 transition-colors cursor-pointer"
              >
                Continue in Text Mode
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VOICE DAILY LIMIT REACHED MODAL */}
      {showVoiceLimitModal && (
        <div className="absolute inset-0 z-[100] flex items-center justify-center bg-black/85 backdrop-blur-md rounded-3xl transition-all">
          <div className="glass-card-dark border border-red-500/30 rounded-3xl p-8 max-w-md w-full text-center shadow-[0_20px_60px_rgba(239,68,68,0.2)]">
            <div className="w-16 h-16 bg-red-500/20 text-red-400 rounded-full flex items-center justify-center mx-auto mb-5 text-3xl font-bold">
              ⏱
            </div>
            <h3 className="text-2xl font-extrabold text-white mb-2">Daily Voice Limit Reached</h3>
            <p className="text-zinc-400 text-sm mb-6 leading-relaxed">
              Your daily voice interview limit has been reached. Upgrade to <strong>Pro</strong> to get 30 minutes of voice interviews per day.
            </p>
            <div className="flex flex-col gap-3">
              <button 
                onClick={handleUpgradeToPro}
                disabled={switchingPlan}
                className="interactive w-full bg-gradient-to-r from-primary to-secondary text-white py-3.5 px-4 rounded-full font-bold hover:scale-105 transition-all shadow-[0_0_20px_rgba(249,115,22,0.4)] disabled:opacity-50"
              >
                {switchingPlan ? 'Upgrading to Pro...' : 'Upgrade to Pro (Demo)'}
              </button>
              <button 
                onClick={() => { setShowVoiceLimitModal(false); setView('pricing'); }}
                className="interactive w-full bg-white/5 border border-white/10 text-white py-3 px-4 rounded-full font-bold hover:bg-white/10 transition-colors text-xs"
              >
                View All Plans
              </button>
              <button 
                onClick={() => { setShowVoiceLimitModal(false); setMode('text'); }}
                className="interactive text-zinc-400 hover:text-white text-xs py-2 transition-colors cursor-pointer"
              >
                Switch to Text Mode
              </button>
            </div>
          </div>
        </div>
      )}

      {/* NO RESUME MODAL */}
      {showNoResumeModal && (
        <div className="absolute inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm transition-all duration-300 rounded-3xl">
          <div className="glass-card-dark border border-white/10 rounded-3xl p-10 max-w-md w-full text-center shadow-[0_20px_60px_rgba(0,0,0,0.8)]">
            <div className="w-16 h-16 bg-amber-500/20 text-amber-400 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
            </div>
            <h3 className="text-2xl font-extrabold text-white mb-3">Resume Required</h3>
            <p className="text-zinc-400 text-sm mb-8 leading-relaxed">
              Please upload your resume before starting the interview. The AI needs to analyze your background to ask relevant questions.
            </p>
            <div className="flex flex-col gap-4">
              <button 
                onClick={() => {
                  setShowNoResumeModal(false);
                  setView('resume');
                }} 
                className="interactive w-full bg-primary text-white py-3 px-4 rounded-full font-bold hover:scale-105 transition-all shadow-[0_0_15px_rgba(249,115,22,0.3)]"
              >
                Upload Resume
              </button>
              <button 
                onClick={() => setShowNoResumeModal(false)} 
                className="interactive w-full bg-white/5 border border-white/10 text-white py-3 px-4 rounded-full font-bold hover:bg-white/10 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* End Interview Confirmation Modal */}
      {showEndConfirm && (
        <div className="absolute inset-0 z-[100] bg-black/80 flex items-center justify-center backdrop-blur-sm transition-all duration-300 rounded-3xl">
          <div className="glass-card-dark border border-white/10 rounded-3xl p-10 max-w-md w-full text-center shadow-[0_20px_60px_rgba(0,0,0,0.8)]">
            <h3 className="text-2xl font-extrabold text-white mb-3">End interview?</h3>
            <p className="text-zinc-400 text-sm mb-8 leading-relaxed">
              Your interview will be evaluated based on the answers you have provided so far.
            </p>
            
            <div className="flex flex-col gap-4">
              {draftText.trim() ? (
                <>
                  <button onClick={handleManualEndWithSubmit} className="interactive w-full bg-gradient-to-r from-primary to-secondary text-white py-3 px-4 rounded-full font-bold hover:scale-105 transition-all shadow-[0_0_15px_rgba(249,115,22,0.3)]">
                    Submit & End
                  </button>
                  <button onClick={handleManualEnd} className="interactive w-full bg-transparent border border-red-500/50 text-red-400 py-3 px-4 rounded-full font-bold hover:bg-red-500/10 transition-colors">
                    End Without Submitting
                  </button>
                </>
              ) : (
                <>
                  <button onClick={() => setShowEndConfirm(false)} className="interactive w-full bg-white/10 border border-white/20 text-white py-3 px-4 rounded-full font-bold hover:bg-white/20 transition-colors">
                    Continue Interview
                  </button>
                  <button onClick={handleManualEnd} className="interactive w-full bg-transparent border border-red-500/50 text-red-400 py-3 px-4 rounded-full font-bold hover:bg-red-500/10 transition-colors">
                    End Interview Now
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TOP CONTROLS & MODE TOGGLE */}
      <div className="flex flex-wrap items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3">
          {!interviewActive ? (
            <button
              onClick={handleStartClick}
              disabled={isBusy}
              className="interactive bg-gradient-to-r from-primary to-secondary text-white py-2.5 px-8 text-[14px] font-bold rounded-full cursor-pointer transition-all duration-300 shadow-[0_0_20px_rgba(249,115,22,0.4)] flex items-center justify-center gap-2 hover:scale-105 disabled:opacity-50"
            >
              ▶ Start Interview
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <div className="glass-card-dark border border-white/10 px-5 py-2 rounded-full flex items-center gap-3">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse"></span>
                <span className="text-xs font-mono font-bold text-white tracking-widest">
                  {formatTime(timeLeft)}
                </span>
              </div>
              <button
                onClick={() => {
                  setShowEndConfirm(true);
                  if (audioRef.current) audioRef.current.pause();
                }}
                disabled={isBusy}
                className="interactive bg-red-500/10 border border-red-500/20 text-red-400 py-1.5 px-4 text-[12px] rounded-full font-bold cursor-pointer transition-colors hover:bg-red-500/20"
              >
                End
              </button>
            </div>
          )}
          {!interviewActive && (
            <button
              onClick={onReset}
              className="interactive bg-[#111] text-zinc-400 border border-white/10 py-2.5 px-6 text-[13px] rounded-full font-bold cursor-pointer transition-all duration-300 inline-flex items-center justify-center gap-2 hover:border-white/30 hover:text-white"
            >
              ↻ Reset
            </button>
          )}
        </div>
        
        <InterviewModeToggle mode={mode} setMode={handleModeChange} disabled={isBusy} />
      </div>

      {/* DURATION SELECTOR */}
      {!interviewActive && (
        <div className="glass-card-dark border border-white/5 rounded-3xl p-5 mb-3 relative overflow-hidden group shrink-0">
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 blur-[80px] rounded-full pointer-events-none"></div>
          <h2 className="text-xs font-bold uppercase tracking-widest text-zinc-400 mb-1">Interview Duration</h2>
          <p className="text-xs text-zinc-500 mb-4">Choose how long you want your AI interview to last.</p>
          <div className="flex flex-wrap items-center gap-2.5 relative z-10">
            {[1, 5, 10, 15, 30].map(min => (
              <button
                key={min}
                onClick={() => handleDurationSelect(min)}
                className={`interactive py-2 px-5 rounded-full text-xs font-bold transition-all duration-300 ${!isCustom && durationMinutes === min ? 'bg-gradient-to-r from-primary to-secondary text-white shadow-[0_0_15px_rgba(249,115,22,0.3)]' : 'bg-[#111] border border-white/10 text-zinc-400 hover:border-white/30 hover:text-white'}`}
              >
                {min} MIN
              </button>
            ))}
            <button
              onClick={() => handleDurationSelect('custom')}
              className={`interactive py-2 px-5 rounded-full text-xs font-bold transition-all duration-300 ${isCustom ? 'bg-gradient-to-r from-primary to-secondary text-white shadow-[0_0_15px_rgba(249,115,22,0.3)]' : 'bg-[#111] border border-white/10 text-zinc-400 hover:border-white/30 hover:text-white'}`}
            >
              CUSTOM
            </button>
            {isCustom && (
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="1"
                  max="30"
                  value={customVal}
                  onChange={handleCustomDurationChange}
                  onBlur={handleCustomBlur}
                  placeholder="1-30 min"
                  className="interactive w-24 bg-[#111] border border-white/20 rounded-full text-center py-1.5 text-xs font-bold text-white outline-none focus:border-primary transition-colors"
                />
                <span className="text-[11px] text-zinc-400 font-mono">(1-30 min)</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* CONVERSATION AREA */}
      <div className="glass-card-dark border border-white/5 rounded-3xl p-6 flex flex-col flex-1 min-h-[220px] overflow-hidden relative">
        <div className="flex justify-between items-center mb-6 border-b border-white/10 pb-4 shrink-0">
          <h2 className="text-[14px] font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-2">
            <span className="text-[16px]">💬</span> CONVERSATION
            <span className="flex items-center gap-1.5 ml-3 text-[10px] bg-emerald-500/10 text-emerald-400 px-2 py-1 rounded-full border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              AI Ready
            </span>
          </h2>
          
          {interviewActive && messages.length > 0 && (
            <div className="flex items-center gap-3">
              <span className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest">Question {currentQuestionApprox} of {totalQuestionsEstimate}</span>
              <div className="w-24 h-1.5 bg-white/10 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-primary to-secondary rounded-full transition-all duration-500" style={{ width: `${progressPercent}%` }}></div>
              </div>
            </div>
          )}
        </div>
        
        <Conversation messages={messages} isBusy={isBusy} resumeIndexed={resumeIndexed} setView={setView} />
      </div>

      {isInterviewCompleted ? (
        <div className="glass-card-dark border border-primary/20 rounded-3xl p-10 flex flex-col items-center justify-center text-center mt-6 shadow-[0_0_30px_rgba(249,115,22,0.1)] relative overflow-hidden shrink-0">
          <div className="absolute inset-0 bg-gradient-to-b from-primary/5 to-transparent pointer-events-none"></div>
          <h2 className="text-2xl font-extrabold text-white mb-3 relative z-10">Interview Completed!</h2>
          <p className="text-zinc-400 mb-8 max-w-md relative z-10">You've reached the end of the interview. Ready to see how you did?</p>
          <button 
            onClick={onViewFeedback}
            className="interactive bg-gradient-to-r from-primary to-secondary text-white font-bold py-3.5 px-10 rounded-full transition-all duration-300 hover:scale-105 hover:shadow-[0_0_20px_rgba(249,115,22,0.4)] relative z-10"
          >
            View Performance →
          </button>
        </div>
      ) : (
        <div className="shrink-0">
          <ResponseInput 
            isBusy={isBusy} 
            disabled={!interviewActive || showEndConfirm} 
            mode={mode}
            text={draftText}
            setText={setDraftText}
            onSendText={onSendText} 
          />
        </div>
      )}

      <audio ref={audioRef} className="hidden" />
    </section>
  );
}
