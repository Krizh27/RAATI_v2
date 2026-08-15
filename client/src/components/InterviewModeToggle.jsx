import React from 'react';

export default function InterviewModeToggle({ mode, setMode, disabled }) {
  return (
    <div className="flex bg-[#111] p-1 rounded-full border border-white/10 w-fit self-end relative z-10">
      <button
        onClick={() => setMode('text')}
        disabled={disabled}
        className={`interactive flex items-center gap-2 px-6 py-2 text-[13px] font-bold rounded-full transition-all duration-300 cursor-pointer ${
          mode === 'text'
            ? 'bg-gradient-to-r from-primary to-secondary text-white shadow-[0_0_15px_rgba(249,115,22,0.4)]'
            : 'text-zinc-400 hover:text-white bg-transparent'
        } disabled:opacity-50 disabled:cursor-not-allowed`}
      >
        <span>✎</span> Text Mode
      </button>
      <button
        onClick={() => setMode('voice')}
        disabled={disabled}
        className={`interactive flex items-center gap-2 px-6 py-2 text-[13px] font-bold rounded-full transition-all duration-300 cursor-pointer ${
          mode === 'voice'
            ? 'bg-gradient-to-r from-primary to-secondary text-white shadow-[0_0_15px_rgba(249,115,22,0.4)]'
            : 'text-zinc-400 hover:text-white bg-transparent'
        } disabled:opacity-50 disabled:cursor-not-allowed`}
      >
        <span>🎙</span> Voice Mode
      </button>
    </div>
  );
}
