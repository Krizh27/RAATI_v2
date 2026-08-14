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
    <section className="flex flex-col h-full relative gap-6">
      {/* End Interview Confirmation Modal */}
      {showEndConfirm && (
        <div className="absolute inset-0 z-50 bg-bg-0/80 flex items-center justify-center backdrop-blur-sm fade-in">
          <div className="bg-bg-1 border border-app-border p-8 max-w-md w-full text-center fade-up">
            <h3 className="text-[16px] font-bold text-text-1 mb-2 font-mono uppercase tracking-widest">End interview?</h3>
            <p className="text-text-3 text-[13px] mb-8">
              Your interview will be evaluated based on the answers provided so far.
            </p>
            
            <div className="flex flex-col gap-3">
              {draftText.trim() ? (
                <>
                  <button onClick={handleManualEndWithSubmit} className="bg-accent text-bg-0 py-3 px-4 font-mono text-[12px] uppercase tracking-widest font-semibold hover:bg-accent-h transition-colors">
                    Submit & End
                  </button>
                  <button onClick={handleManualEnd} className="bg-transparent border border-danger text-danger py-3 px-4 font-mono text-[12px] uppercase tracking-widest font-semibold hover:bg-danger/10 transition-colors">
                    End Without Submitting
                  </button>
                </>
              ) : (
                <>
                  <button onClick={() => setShowEndConfirm(false)} className="bg-bg-2 border border-app-border text-text-1 py-3 px-4 font-mono text-[12px] uppercase tracking-widest hover:border-accent hover:text-accent transition-colors">
                    Continue Interview
                  </button>
                  <button onClick={handleManualEnd} className="bg-transparent border border-danger text-danger py-3 px-4 font-mono text-[12px] uppercase tracking-widest hover:bg-danger/10 transition-colors">
                    End Interview
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="flex justify-between items-end border-b border-app-border pb-4">
        <div className="flex gap-4 items-center">
          {!interviewActive && (
            <button
              onClick={onStart}
              disabled={interviewActive || isBusy}
              className="bg-accent text-bg-0 py-2.5 px-6 text-[13px] font-mono uppercase tracking-widest font-semibold cursor-pointer transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-accent-h"
            >
              Start Interview
            </button>
          )}
          {interviewActive && !isInterviewCompleted && (
            <div className="flex items-center gap-6">
              <div className="flex flex-col">
                <span className="text-[10px] font-mono uppercase tracking-widest text-text-3 mb-0.5">Time Remaining</span>
                <div className={`font-mono text-xl font-bold ${timeLeft <= 60 ? 'text-danger' : 'text-accent'}`}>
                  {formatTime(timeLeft)}
                </div>
              </div>
              <button
                onClick={() => {
                  setShowEndConfirm(true);
                  if (audioRef.current) audioRef.current.pause();
                }}
                disabled={isBusy}
                className="bg-transparent border border-danger text-danger py-2 px-4 text-[11px] font-mono uppercase tracking-widest cursor-pointer transition-colors hover:bg-danger/10"
              >
                End
              </button>
            </div>
          )}
          <button
            onClick={onReset}
            className="bg-transparent text-text-3 py-2 px-3 text-[11px] font-mono uppercase tracking-widest cursor-pointer transition-colors hover:text-text-1"
          >
            Reset
          </button>
        </div>
        
        <InterviewModeToggle mode={mode} setMode={setMode} disabled={isBusy} />
      </div>

      {!interviewActive && (
        <div className="bg-bg-1 border border-app-border p-6 transition-colors duration-250">
          <h2 className="text-[11px] font-mono uppercase tracking-widest text-text-3 mb-4">Interview Duration</h2>
          <div className="flex flex-wrap items-center gap-2">
            {[5, 10, 15, 30].map(min => (
              <button
                key={min}
                onClick={() => handleDurationSelect(min)}
                className={`py-2 px-4 text-[12px] font-mono transition-colors ${!isCustom && durationMinutes === min ? 'bg-accent text-bg-0' : 'bg-bg-2 border border-app-border text-text-2 hover:border-accent hover:text-accent'}`}
              >
                {min} MIN
              </button>
            ))}
            <button
              onClick={() => handleDurationSelect('custom')}
              className={`py-2 px-4 text-[12px] font-mono transition-colors ${isCustom ? 'bg-accent text-bg-0' : 'bg-bg-2 border border-app-border text-text-2 hover:border-accent hover:text-accent'}`}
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
                  className="w-16 bg-bg-2 border border-app-border text-center py-1.5 text-[12px] font-mono outline-none focus:border-accent text-text-1"
                />
                <span className="text-[11px] font-mono text-text-3 uppercase tracking-widest">minutes</span>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col gap-4">
        <Conversation messages={messages} isBusy={isBusy} />
      </div>

      {isInterviewCompleted ? (
        <div className="bg-bg-1 border border-app-border p-8 flex flex-col items-center justify-center text-center fade-up">
          <h2 className="text-[16px] font-bold text-text-1 mb-2 font-mono uppercase tracking-widest">Interview Completed</h2>
          <p className="text-text-3 text-[13px] mb-6">Evaluation is ready.</p>
          <button 
            onClick={onViewFeedback}
            className="bg-accent hover:bg-accent-h text-bg-0 font-mono text-[12px] uppercase tracking-widest py-3 px-8 transition-colors"
          >
            View Results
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
