import React from 'react';

export default function StatusIndicator({ status }) {
  let dotClass = 'w-1.5 h-1.5 bg-text-3 transition-colors duration-400';
  let label = 'IDLE';
  
  if (status === 'ready') {
    dotClass = 'w-1.5 h-1.5 bg-success';
    label = 'READY';
  } else if (status === 'loading') {
    dotClass = 'w-1.5 h-1.5 bg-warn animate-pulse';
    label = 'PROCESSING';
  } else if (status === 'error') {
    dotClass = 'w-1.5 h-1.5 bg-danger';
    label = 'ERROR';
  }

  return (
    <div className="flex items-center gap-2" title="Session status">
      <div className={dotClass}></div>
      <span className="text-[10px] font-mono tracking-widest text-text-3 hidden sm:inline">{label}</span>
    </div>
  );
}
