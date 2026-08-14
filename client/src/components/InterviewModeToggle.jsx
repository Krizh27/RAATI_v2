import React from 'react';

export default function InterviewModeToggle({ mode, setMode, disabled }) {
  return (
    <div className="flex bg-bg-1 border border-app-border w-fit self-end">
      <button
        onClick={() => setMode('text')}
        disabled={disabled}
        className={`px-4 py-2 text-[11px] font-mono tracking-widest uppercase transition-all duration-200 cursor-pointer ${
          mode === 'text'
            ? 'bg-accent text-bg-0 font-bold'
            : 'text-text-3 hover:text-text-1 hover:bg-bg-2'
        } disabled:opacity-50 disabled:cursor-not-allowed`}
      >
        Text Mode
      </button>
      <button
        onClick={() => setMode('voice')}
        disabled={disabled}
        className={`px-4 py-2 text-[11px] font-mono tracking-widest uppercase transition-all duration-200 cursor-pointer border-l border-app-border ${
          mode === 'voice'
            ? 'bg-accent text-bg-0 font-bold'
            : 'text-text-3 hover:text-text-1 hover:bg-bg-2'
        } disabled:opacity-50 disabled:cursor-not-allowed`}
      >
        Voice Mode
      </button>
    </div>
  );
}
