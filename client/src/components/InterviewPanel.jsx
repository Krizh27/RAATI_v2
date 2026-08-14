import React, { useRef, useEffect, useState } from 'react';
import Conversation from './Conversation';
import ResponseInput from './ResponseInput';
import InterviewModeToggle from './InterviewModeToggle';
import { endInterview } from '../services/api';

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
  onViewFeedback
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

  useEffect(() => {
    if (ttsUrl && audioRef.current) {
      audioRef.current.src = ttsUrl;
      audioRef.current.play().catch(e => console.error('Audio playback failed', e));
    }
  }, [ttsUrl]);

  // Stop TTS if mode is switched to text
  useEffect(() => {
    if (mode === 'text' && audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  }, [mode]);

  // Global Timer Logic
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

  // Reset timer if interview goes inactive
  useEffect(() => {
    if (!interviewActive) {
      setTimeLeft(durationMinutes * 60);
      setDraftText('');
      setShowEndConfirm(false);
    }
  }, [interviewActive, durationMinutes]);

  const handleTimeExpired = async () => {
    try {
      await endInterview('time_expired');
      setIsInterviewCompleted(true);
    } catch (e) {
      console.error(e);
    }
  };

  const handleManualEnd = async () => {
    try {
      await endInterview('manual');
      setShowEndConfirm(false);
      setIsInterviewCompleted(true);
      // Wait a moment and then trigger feedback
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

  const handleDurationSelect = (val) => {
    if (val === 'custom') {
      setIsCustom(true);
    } else {
      setIsCustom(false);
      setDurationMinutes(val);
    }
  };

  const handleCustomDurationChange = (e) => {
    const val = parseInt(e.target.value, 10);
    setCustomVal(e.target.value);
    if (!isNaN(val) && val >= 1 && val <= 30) {
      setDurationMinutes(val);
    }
  };

  return (
    <section className="flex flex-col h-full relative">
      {/* End Interview Confirmation Modal */}
      {showEndConfirm && (
        <div className="absolute inset-0 z-50 bg-black/50 flex items-center justify-center rounded-[20px] backdrop-blur-sm fade-in">
          <div className="bg-bg-1 border border-app-border rounded-lg p-6 shadow-card max-w-md w-full text-center fade-up">
            <h3 className="text-lg font-bold text-text-1 mb-2">End interview?</h3>
            <p className="text-text-3 text-sm mb-6">
              Your interview will be evaluated based on the answers you have provided so far.
            </p>
            
            <div className="flex flex-col gap-3">
              {draftText.trim() ? (
                <>
                  <button onClick={handleManualEndWithSubmit} className="bg-accent text-white py-2 px-4 rounded-sm font-semibold hover:bg-accent-h transition-colors">
                    Submit & End
                  </button>
                  <button onClick={handleManualEnd} className="bg-transparent border border-danger text-danger py-2 px-4 rounded-sm font-semibold hover:bg-danger/10 transition-colors">
                    End Without Submitting
                  </button>
                </>
              ) : (
                <>
                  <button onClick={() => setShowEndConfirm(false)} className="bg-bg-2 border border-app-border text-text-1 py-2 px-4 rounded-sm font-semibold hover:border-accent hover:text-accent transition-colors">
                    Continue Interview
                  </button>
                  <button onClick={handleManualEnd} className="bg-transparent border border-danger text-danger py-2 px-4 rounded-sm font-semibold hover:bg-danger/10 transition-colors">
                    End Interview
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="flex justify-between items-center mb-5">
        <div className="flex gap-3 items-center">
          {!interviewActive && (
            <button
              onClick={onStart}
              disabled={interviewActive || isBusy}
              className="bg-gradient-to-br from-accent to-accent-2 text-white py-3 px-7 text-[15px] shadow-btn rounded-sm font-sans font-semibold cursor-pointer border-none transition-all duration-200 inline-flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed hover:not-disabled:-translate-y-0.5 hover:not-disabled:brightness-110"
            >
              ▶ Start Interview
            </button>
          )}
          {interviewActive && !isInterviewCompleted && (
            <div className="flex items-center gap-4">
              <div className={`font-mono text-xl font-bold ${timeLeft <= 60 ? 'text-danger mic-pulse' : 'text-accent'}`}>
                {formatTime(timeLeft)}
              </div>
              <button
                onClick={() => {
                  setShowEndConfirm(true);
                  // stop TTS if playing
                  if (audioRef.current) {
                    audioRef.current.pause();
                  }
                }}
                disabled={isBusy}
                className="bg-transparent border border-danger text-danger py-2 px-4 text-[13px] rounded-sm font-sans font-semibold cursor-pointer transition-colors hover:bg-danger/10"
              >
                End Interview
              </button>
            </div>
          )}
          <button
            onClick={onReset}
            className="bg-transparent text-text-2 border border-app-border py-2 px-4 text-[13px] rounded-sm font-sans font-semibold cursor-pointer transition-all duration-200 inline-flex items-center justify-center gap-2 hover:border-danger hover:text-danger"
          >
            ↺ Reset
          </button>
        </div>
        
        <InterviewModeToggle mode={mode} setMode={setMode} disabled={isBusy} />
      </div>

      {!interviewActive && (
        <div className="bg-bg-1 border border-app-border rounded-[20px] p-6 shadow-card transition-colors duration-250 mb-5">
          <h2 className="text-[14px] font-semibold uppercase tracking-widest text-text-2 mb-3">Interview Duration</h2>
          <div className="flex flex-wrap items-center gap-3">
            {[5, 10, 15, 30].map(min => (
              <button
                key={min}
                onClick={() => handleDurationSelect(min)}
                className={`py-2 px-4 rounded-sm text-[13px] font-semibold transition-colors ${!isCustom && durationMinutes === min ? 'bg-accent text-white shadow-btn' : 'bg-bg-2 border border-app-border text-text-2 hover:border-accent hover:text-accent'}`}
              >
                {min} MIN
              </button>
            ))}
            <button
              onClick={() => handleDurationSelect('custom')}
              className={`py-2 px-4 rounded-sm text-[13px] font-semibold transition-colors ${isCustom ? 'bg-accent text-white shadow-btn' : 'bg-bg-2 border border-app-border text-text-2 hover:border-accent hover:text-accent'}`}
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
                  placeholder="1-30"
                  className="w-16 bg-bg-2 border border-app-border rounded-sm text-center py-1.5 text-[13px] outline-none focus:border-accent"
                />
                <span className="text-[13px] text-text-3">minutes</span>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="bg-bg-1 border border-app-border rounded-[20px] p-6 shadow-card transition-colors duration-250 focus-within:border-border-h flex flex-col">
        <h2 className="text-[14px] font-semibold uppercase tracking-widest text-text-2 mb-4 flex items-center gap-2">
          <span className="text-[16px]">💬</span> Conversation
        </h2>
        <Conversation messages={messages} isBusy={isBusy} />
      </div>

      {isInterviewCompleted ? (
        <div className="bg-bg-1 border border-app-border rounded-[20px] p-8 shadow-card flex flex-col items-center justify-center text-center fade-up mt-4">
          <h2 className="text-xl font-bold text-text-1 mb-2">Interview Completed!</h2>
          <p className="text-text-3 mb-6">You've reached the end of the interview. Ready to see how you did?</p>
          <button 
            onClick={onViewFeedback}
            className="bg-accent hover:bg-accent-h text-white font-semibold py-3 px-8 rounded-sm shadow-btn transition-all duration-200 text-lg"
          >
            Generate Analysis
          </button>
        </div>
      ) : (
        <ResponseInput 
          isBusy={isBusy} 
          disabled={!interviewActive || showEndConfirm} 
          mode={mode}
          text={draftText}
          setText={setDraftText}
          onSendText={onSendText} 
        />
      )}

      <audio ref={audioRef} className="hidden" />
    </section>
  );
}
