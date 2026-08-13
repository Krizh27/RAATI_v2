import React, { useState, useEffect } from 'react';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';

export default function ResponseInput({ isBusy, disabled, mode, onSendText }) {
  const [text, setText] = useState('');
  
  const {
    isListening,
    micStatus,
    startListening,
    stopListening,
    cancelListening
  } = useSpeechRecognition({
    onTranscript: (transcript) => {
      // Feature 1: Update editable draft instead of sending immediately
      setText((prev) => (prev ? prev + ' ' + transcript : transcript));
    }
  });

  // Feature 2: Stop listening if switched to text mode while active
  useEffect(() => {
    if (mode === 'text' && isListening) {
      cancelListening();
    }
  }, [mode, isListening, cancelListening]);

  const handleSend = () => {
    if (!text.trim() || isBusy || disabled) return;
    onSendText(text.trim());
    setText('');
  };

  return (
    <div className="bg-bg-1 border border-app-border rounded-[20px] p-6 shadow-card transition-colors duration-250 focus-within:border-border-h mt-5">
      <h2 className="text-[14px] font-semibold uppercase tracking-widest text-text-2 mb-4 flex items-center gap-2">
        <span className="text-[16px]">🎙️</span> Your Response
      </h2>

      <div className="flex gap-3.5 items-start mb-3">
        {mode === 'voice' && (
          <button
            className={`w-[72px] h-[72px] min-w-[72px] rounded-full bg-bg-2 border-2 flex items-center justify-center transition-all duration-200 relative shrink-0 ${
              isListening 
                ? 'border-danger bg-danger/15 mic-pulse' 
                : 'border-app-border cursor-pointer hover:border-accent hover:bg-accent/10 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-app-border disabled:hover:bg-bg-2'
            }`}
            disabled={disabled || isBusy}
            onMouseDown={startListening}
            onTouchStart={startListening}
            onMouseUp={stopListening}
            onTouchEnd={stopListening}
            onMouseLeave={cancelListening}
            title="Hold to record"
            aria-label="Hold to record, release to transcribe"
          >
            <span className="text-[28px]">🎤</span>
          </button>
        )}

        <div className="flex-1 flex flex-col gap-2">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            disabled={disabled || isBusy || isListening}
            placeholder={mode === 'voice' ? "Speak to transcribe, or type your answer here..." : "Type your answer here..."}
            rows="3"
            className="w-full bg-bg-2 border border-app-border rounded-sm text-text-1 py-2.5 px-3.5 font-sans text-[14px] resize-y outline-none transition-colors duration-200 leading-[1.5] focus:border-accent disabled:opacity-50 disabled:cursor-not-allowed placeholder:text-text-3"
          />
          <button
            onClick={handleSend}
            disabled={disabled || isBusy || !text.trim() || isListening}
            className="inline-flex items-center justify-center gap-2 py-2.5 px-5 rounded-sm font-sans text-[14px] font-semibold cursor-pointer border-none transition-all duration-200 whitespace-nowrap bg-accent text-white w-full disabled:opacity-40 disabled:cursor-not-allowed hover:not-disabled:bg-accent-h hover:not-disabled:shadow-btn hover:not-disabled:-translate-y-[1px]"
          >
            Send
          </button>
        </div>
      </div>

      {mode === 'voice' && micStatus && (
        <div className="text-[13px] text-warn mt-2 flex items-center gap-1.5">
          {micStatus}
        </div>
      )}
    </div>
  );
}
