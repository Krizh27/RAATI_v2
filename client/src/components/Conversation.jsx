import React, { useEffect, useRef } from 'react';

export default function Conversation({ messages, isBusy }) {
  const containerRef = useRef(null);

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [messages, isBusy]);

  return (
    <div className="overflow-y-auto pr-1 flex flex-col gap-4 max-h-[440px]" ref={containerRef}>
      {messages.length === 0 ? (
        <div className="text-text-3 text-[14px] text-center m-auto py-8">
          Upload a resume, index it, then start the interview.
        </div>
      ) : (
        messages.map((msg, idx) => (
          <div key={idx} className="flex flex-col gap-1 fade-up">
            <div className={`text-[11px] font-semibold uppercase tracking-widest ${msg.role === 'assistant' ? 'text-accent-h' : 'text-accent-2 text-right'}`}>
              {msg.role === 'assistant' ? '🎤 Interviewer' : '🧑 You'}
            </div>
            <div className={`py-3 px-4 rounded-[14px] text-[14px] leading-[1.65] max-w-[90%] ${
              msg.role === 'assistant' 
                ? 'bg-bg-2 border border-app-border rounded-tl-sm self-start text-text-1' 
                : 'bg-accent/10 border border-accent/20 rounded-tr-sm self-end text-left text-text-1'
            }`}>
              {msg.text.includes('⚠️ Error:') ? <span className="text-danger">{msg.text}</span> : msg.text}
            </div>
          </div>
        ))
      )}
      
      {isBusy && messages.length > 0 && messages[messages.length - 1].role === 'user' && (
        <div className="flex flex-col gap-1 fade-up">
          <div className="text-[11px] font-semibold uppercase tracking-widest text-accent-h">
            🎤 Interviewer
          </div>
          <div className="py-3 px-4 rounded-[14px] text-[14px] leading-[1.65] max-w-[90%] bg-bg-2 border border-app-border rounded-tl-sm self-start text-text-1 loading-dots">
            Thinking
          </div>
        </div>
      )}
    </div>
  );
}
