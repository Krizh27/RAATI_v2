import React from 'react';
import StatusIndicator from './StatusIndicator';

export default function Header({ status }) {
  return (
    <header className="sticky top-0 z-100 bg-bg-0/85 backdrop-blur-md border-b border-app-border px-7 h-[60px] flex items-center">
      <div className="w-full max-w-[1400px] mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="text-[22px]">🎤</span>
          <span className="text-[17px] font-bold tracking-tight bg-gradient-to-r from-accent-h to-accent-2 bg-clip-text text-transparent">
            AI Mock Interviewer
          </span>
          <span className="text-[10px] font-semibold uppercase tracking-widest py-0.5 px-2 rounded-full border border-accent text-accent-h">
            Prototype
          </span>
        </div>
        <StatusIndicator status={status} />
      </div>
    </header>
  );
}
