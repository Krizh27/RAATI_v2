import React from 'react';

export default function StatusIndicator({ status }) {
  // status: 'ready' | 'loading' | 'error' | ''
  let dotClass = 'w-2.5 h-2.5 rounded-full bg-text-3 transition-colors duration-400';
  
  if (status === 'ready') {
    dotClass += ' bg-success shadow-[0_0_8px_var(--color-success)]';
  } else if (status === 'loading') {
    dotClass += ' bg-warn animate-pulse';
  } else if (status === 'error') {
    dotClass += ' bg-danger';
  }

  return <div className={dotClass} title="Session status"></div>;
}
