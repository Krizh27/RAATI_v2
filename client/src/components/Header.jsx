import React from 'react';
import StatusIndicator from './StatusIndicator';

export default function Header({ status }) {
  return (
    <header className="border-b border-app-border bg-bg-1/80 backdrop-blur-md sticky top-0 z-40 transition-colors duration-250">
      <div className="max-w-[1400px] mx-auto px-8 h-[60px] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-[14px] font-mono tracking-[0.2em] uppercase font-bold text-text-1 m-0 flex items-center gap-2">
            RAATI
            <span className="bg-bg-3 text-text-3 px-1.5 py-0.5 text-[9px] font-mono uppercase tracking-widest border border-app-border leading-none">v2.0</span>
          </h1>
        </div>
        <div className="flex items-center gap-6">
          <nav className="hidden md:flex items-center gap-6 text-[13px] font-medium text-text-2">
            <span className="hover:text-text-1 cursor-pointer transition-colors">Interview</span>
            <span className="hover:text-text-1 cursor-pointer transition-colors">Resume</span>
            <span className="hover:text-text-1 cursor-pointer transition-colors">Requirements</span>
          </nav>
          <StatusIndicator status={status} />
        </div>
      </div>
    </header>
  );
}
