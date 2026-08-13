import React, { useRef, useEffect } from 'react';
import Conversation from './Conversation';
import ResponseInput from './ResponseInput';
import InterviewModeToggle from './InterviewModeToggle';

export default function InterviewPanel({
  interviewActive,
  isBusy,
  messages,
  mode,
  setMode,
  onStart,
  onReset,
  onSendText,
  ttsUrl,
  isInterviewCompleted,
  onViewFeedback
}) {
  const audioRef = useRef(null);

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

  return (
    <section className="flex flex-col h-full">
      <div className="flex justify-between items-center mb-5">
        <div className="flex gap-3 items-center">
          <button
            onClick={onStart}
            disabled={interviewActive || isBusy}
            className="bg-gradient-to-br from-accent to-accent-2 text-white py-3 px-7 text-[15px] shadow-btn rounded-sm font-sans font-semibold cursor-pointer border-none transition-all duration-200 inline-flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed hover:not-disabled:-translate-y-0.5 hover:not-disabled:brightness-110"
          >
            ▶ Start Interview
          </button>
          <button
            onClick={onReset}
            className="bg-transparent text-text-2 border border-app-border py-3 px-5 text-[15px] rounded-sm font-sans font-semibold cursor-pointer transition-all duration-200 inline-flex items-center justify-center gap-2 hover:border-danger hover:text-danger"
          >
            ↺ Reset
          </button>
        </div>
        
        <InterviewModeToggle mode={mode} setMode={setMode} disabled={isBusy} />
      </div>

      <div className="bg-bg-1 border border-app-border rounded-[20px] p-6 shadow-card transition-colors duration-250 focus-within:border-border-h flex flex-col">
        <h2 className="text-[14px] font-semibold uppercase tracking-widest text-text-2 mb-4 flex items-center gap-2">
          <span className="text-[16px]">💬</span> Conversation
        </h2>
        <Conversation messages={messages} isBusy={isBusy} />
      </div>

      {isInterviewCompleted ? (
        <div className="bg-bg-1 border border-app-border rounded-[20px] p-8 shadow-card flex flex-col items-center justify-center text-center fade-up mt-4">
          <h2 className="text-xl font-bold text-text-1 mb-2">Interview Completed!</h2>
          <p className="text-text-3 mb-6">You've answered all 5 questions. Ready to see how you did?</p>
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
          disabled={!interviewActive} 
          mode={mode}
          onSendText={onSendText} 
        />
      )}

      <audio ref={audioRef} className="hidden" />
    </section>
  );
}
