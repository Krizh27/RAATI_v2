import React, { useState, useEffect } from 'react';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';

export default function ResponseInput({ isBusy, disabled, mode, onSendText, text, setText }) {
  const [lastSttLatency, setLastSttLatency] = useState(0);

  const {
    isListening,
    micStatus,
    startListening,
    stopListening,
    cancelListening
  } = useSpeechRecognition({
    onTranscript: (transcript, latency) => {
      // Feature 1: Update editable draft instead of sending immediately
      setText((prev) => (prev ? prev + ' ' + transcript : transcript));
      if (latency) setLastSttLatency(latency);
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
    onSendText(text.trim(), lastSttLatency);
    setText('');
    setLastSttLatency(0);
  };

  return (
    <div className="bg-bg-1 border-t border-app-border pt-6 mt-4">
      <div className="flex gap-4 items-start">
        {mode === 'voice' && (
          <div className="flex flex-col gap-2 shrink-0 w-[80px]">
            <button
              className={`w-full h-[80px] bg-bg-2 border transition-all duration-200 flex flex-col items-center justify-center gap-2 ${
                isListening 
                  ? 'border-accent bg-accent/5 mic-pulse' 
                  : 'border-app-border cursor-pointer hover:border-text-3 hover:bg-bg-3 disabled:opacity-40 disabled:cursor-not-allowed'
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
              <span className="text-[24px]">🎙️</span>
              {isListening && <span className="text-[9px] font-mono tracking-widest uppercase text-accent font-bold">● LISTENING</span>}
            </button>
          </div>
        )}

        <div className="flex-1 flex flex-col gap-3">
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
            placeholder={mode === 'voice' ? "Hold 🎙️ to transcribe, or type here..." : "Type your answer here..."}
            rows="3"
            className="w-full bg-bg-0 border border-app-border rounded-none text-text-1 py-3 px-4 font-mono text-[12px] resize-y outline-none transition-colors duration-200 leading-[1.6] focus:border-accent disabled:opacity-50 disabled:cursor-not-allowed placeholder:text-text-3"
          />
          <button
            onClick={handleSend}
            disabled={disabled || isBusy || !text.trim() || isListening}
            className="w-full py-3 px-6 font-mono text-[12px] uppercase tracking-widest font-semibold cursor-pointer transition-colors whitespace-nowrap bg-accent text-bg-0 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-accent-h"
          >
            Submit Response
          </button>
        </div>
      </div>

      {mode === 'voice' && micStatus && (
        <div className="text-[11px] font-mono text-warn mt-3 border-l-2 border-warn pl-2 uppercase tracking-widest">
          {micStatus}
        </div>
      )}
    </div>
  );
}
