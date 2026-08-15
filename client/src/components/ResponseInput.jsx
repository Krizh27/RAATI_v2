import React, { useState, useEffect } from 'react';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';

export default function ResponseInput({ isBusy, disabled, mode, onSendText, text, setText }) {
  const {
    isListening,
    micStatus,
    startListening,
    stopListening,
    cancelListening
  } = useSpeechRecognition({
    onTranscript: (transcript) => {
      setText((prev) => (prev ? prev + ' ' + transcript : transcript));
    }
  });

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
    <div className="glass-card-dark border border-white/5 rounded-3xl p-6 shadow-[0_10px_40px_rgba(0,0,0,0.5)] mt-6 relative overflow-hidden group">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-[13px] font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-2">
          <span className="text-[16px]">🎙</span> YOUR RESPONSE
        </h2>
        <span className="text-[11px] font-bold uppercase tracking-wider text-primary bg-primary/10 px-3 py-1 rounded-full border border-primary/20">
          {mode === 'voice' ? 'Voice Input' : 'Text Input'}
        </span>
      </div>

      <div className="flex flex-col md:flex-row gap-4 items-start">
        {mode === 'voice' && (
          <div className="flex flex-col items-center gap-2 shrink-0 self-center md:self-start pt-1">
            <button
              className={`interactive w-16 h-16 rounded-full flex items-center justify-center transition-all duration-300 relative group cursor-pointer ${
                isListening 
                  ? 'bg-red-500/10 border-2 border-red-500 shadow-[0_0_20px_rgba(239,68,68,0.4)]' 
                  : 'bg-[#151515] border border-primary/40 hover:border-primary hover:shadow-[0_0_20px_rgba(249,115,22,0.3)] disabled:opacity-40 disabled:cursor-not-allowed'
              }`}
              disabled={disabled || isBusy}
              onMouseDown={startListening}
              onTouchStart={startListening}
              onMouseUp={stopListening}
              onTouchEnd={stopListening}
              onMouseLeave={cancelListening}
              title="Hold to record"
            >
              {isListening && (
                <div className="absolute inset-0 rounded-full border-2 border-red-500 animate-ping opacity-20"></div>
              )}
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={isListening ? 'text-red-500' : 'text-primary group-hover:scale-110 transition-transform'}><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>
            </button>
            {isListening && <span className="text-[11px] font-bold text-red-500 animate-pulse">● Recording...</span>}
          </div>
        )}

        <div className="flex-1 flex flex-col gap-4 w-full">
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
            placeholder={mode === 'voice' ? "Speak to transcribe, or type your answer..." : "Type your answer here..."}
            rows="4"
            className="interactive w-full rounded-[18px] py-[18px] px-5 font-sans text-[15px] resize-y outline-none transition-all duration-300 leading-relaxed disabled:opacity-50 disabled:cursor-not-allowed caret-primary placeholder:text-[#8A8A8A]"
            style={{
              backgroundColor: '#151515',
              color: '#FFFFFF',
              border: '1px solid rgba(255, 255, 255, 0.1)',
            }}
            onFocus={(e) => e.target.style.border = '1px solid #8B5CF6'}
            onBlur={(e) => e.target.style.border = '1px solid rgba(255, 255, 255, 0.1)'}
          />
          <div className="flex justify-between items-center">
            <span className="text-xs text-zinc-600 font-medium">{text.length} characters</span>
            <button
              type="button"
              onClick={handleSend}
              disabled={disabled || isBusy || !text.trim() || isListening}
              className="interactive flex items-center gap-2 py-3 px-8 rounded-full font-bold text-[14px] cursor-pointer transition-all duration-300 bg-gradient-to-r from-primary to-secondary text-white disabled:opacity-40 disabled:cursor-not-allowed hover:not-disabled:-translate-y-0.5 hover:not-disabled:shadow-[0_0_20px_rgba(249,115,22,0.4)]"
            >
              Send →
            </button>
          </div>
        </div>
      </div>
      {mode === 'voice' && micStatus && !isListening && (
        <div className="text-[12px] text-amber-500 mt-3 font-medium">
          {micStatus}
        </div>
      )}
    </div>
  );
}
