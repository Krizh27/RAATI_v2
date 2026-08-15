import React, { useEffect, useRef } from 'react';

export default function Conversation({ messages, isBusy, resumeIndexed, setView }) {
  const containerRef = useRef(null);

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [messages, isBusy]);

  return (
    <div className="overflow-y-auto pr-2 flex flex-col gap-6 max-h-[500px] hidden-scrollbar" ref={containerRef}>
      {messages.length === 0 ? (
        !resumeIndexed ? (
          <div className="flex flex-col items-center justify-center m-auto py-10 text-center fade-up glass-card-dark p-8 rounded-3xl border border-amber-500/20 max-w-md shadow-2xl">
            <div className="w-14 h-14 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mb-4 text-amber-400">
              <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M7 7h10"/><path d="M7 12h10"/><path d="M7 17h6"/></svg>
            </div>
            <div className="inline-block px-3 py-1 bg-amber-500/10 border border-amber-500/30 text-amber-400 text-[10px] font-bold rounded-full uppercase tracking-wider mb-3">
              🔒 Resume Required
            </div>
            <h3 className="text-xl font-extrabold text-white mb-2">Resume Not Indexed Yet</h3>
            <p className="text-xs text-zinc-400 mb-6 leading-relaxed">
              You must upload, validate, and index a PDF resume before starting your personalized AI mock interview.
            </p>
            <button
              onClick={() => setView('resume')}
              className="interactive bg-primary hover:bg-primary/90 text-white px-6 py-2.5 rounded-full font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-[0_0_15px_rgba(139,92,246,0.3)] cursor-pointer"
            >
              📄 Upload & Index Resume Now →
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center m-auto py-12 text-center fade-up">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4 border border-primary/20 text-primary">
              <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>
            </div>
            <h3 className="text-xl font-extrabold text-white mb-2">Ready for your interview?</h3>
            <p className="text-sm text-zinc-400 max-w-sm">Click <strong className="text-primary">Start Interview</strong> above to begin your AI mock session.</p>
          </div>
        )
      ) : (
        messages.map((msg, idx) => (
          <div key={idx} className={`flex flex-col gap-1 fade-up ${msg.role === 'assistant' ? 'items-start' : 'items-end'}`}>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-widest text-zinc-500">
                {msg.role === 'assistant' ? 'AI Interviewer' : 'You'}
              </span>
            </div>
            <div className={`py-4 px-5 rounded-2xl text-[15px] leading-relaxed max-w-[85%] ${
              msg.role === 'assistant' 
                ? 'bg-white/5 border border-white/10 text-white rounded-tl-sm shadow-[0_4px_20px_rgba(0,0,0,0.2)]' 
                : 'bg-primary/10 border border-primary/20 text-white rounded-tr-sm shadow-[0_4px_20px_rgba(249,115,22,0.1)]'
            }`}>
              {msg.text.includes('⚠️ Error:') ? <span className="text-red-400">{msg.text}</span> : msg.text}
            </div>
          </div>
        ))
      )}
      
      {isBusy && messages.length > 0 && messages[messages.length - 1].role === 'user' && (
        <div className="flex flex-col gap-1 items-start fade-up">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-widest text-zinc-500">AI Interviewer</span>
          </div>
          <div className="py-4 px-6 rounded-2xl text-[15px] bg-white/5 border border-white/10 rounded-tl-sm text-zinc-400 flex items-center gap-2 shadow-[0_4px_20px_rgba(0,0,0,0.2)]">
             <div className="w-1.5 h-1.5 bg-primary rounded-full animate-pulse" style={{ animationDelay: '0ms' }}></div>
             <div className="w-1.5 h-1.5 bg-primary rounded-full animate-pulse" style={{ animationDelay: '150ms' }}></div>
             <div className="w-1.5 h-1.5 bg-primary rounded-full animate-pulse" style={{ animationDelay: '300ms' }}></div>
          </div>
        </div>
      )}
    </div>
  );
}
