import React from 'react';

export default function InterviewModeToggle({ mode, setMode, disabled }) {
  return (
    <div className="flex bg-bg-2 p-1 rounded-sm border border-app-border w-fit mb-4 self-end">
      <button
        onClick={() => setMode('text')}
        disabled={disabled}
        className={`px-4 py-1.5 text-[13px] font-semibold rounded-sm transition-all duration-200 cursor-pointer ${
          mode === 'text'
            ? 'bg-accent text-white shadow-btn'
            : 'text-text-3 hover:text-text-1 bg-transparent'
        } disabled:opacity-50 disabled:cursor-not-allowed`}
      >
        Text Mode
      </button>
      <button
        onClick={() => setMode('voice')}
        disabled={disabled}
        className={`px-4 py-1.5 text-[13px] font-semibold rounded-sm transition-all duration-200 cursor-pointer ${
          mode === 'voice'
            ? 'bg-accent text-white shadow-btn'
            : 'text-text-3 hover:text-text-1 bg-transparent'
        } disabled:opacity-50 disabled:cursor-not-allowed`}
      >
        Voice Mode
      </button>
    </div>
  );
}
