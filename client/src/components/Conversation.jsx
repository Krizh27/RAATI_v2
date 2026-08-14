import React, { useEffect, useRef } from 'react';

export default function Conversation({ messages, isBusy }) {
  const containerRef = useRef(null);

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [messages, isBusy]);

  return (
    <div className="overflow-y-auto pr-1 flex flex-col max-h-[500px]" ref={containerRef}>
      {messages.length === 0 ? (
        <div className="text-text-3 font-mono text-[12px] text-center m-auto py-8">
          Awaiting interview start...
        </div>
      ) : (
        messages.map((msg, idx) => {
          const text = msg.text ?? msg.content ?? '';
          return (
            <div key={idx} className="flex flex-col gap-1.5 fade-up mb-5">
              <div className={`text-[10px] font-mono tracking-widest uppercase ${msg.role === 'assistant' ? 'text-accent' : 'text-text-3'}`}>
                {msg.role === 'assistant' ? 'INTERVIEWER' : 'YOU'}
              </div>
              <div className={`text-[14px] leading-[1.7] pl-3 border-l-2 ${msg.role === 'assistant' ? 'text-text-1 border-accent' : 'text-text-2 border-app-border'}`}>
                {text.includes('⚠️ Error:') ? <span className="text-danger">{text}</span> : text}
              </div>
            </div>
          );
        })
      )}
      
      {isBusy && messages.length > 0 && messages[messages.length - 1].role === 'user' && (
        <div className="flex flex-col gap-1.5 fade-up mb-5">
          <div className="text-[10px] font-mono tracking-widest uppercase text-accent">
            INTERVIEWER
          </div>
          <div className="text-[14px] leading-[1.7] pl-3 border-l-2 border-accent text-text-1 loading-dots">
            Analyzing
          </div>
        </div>
      )}
    </div>
  );
}
