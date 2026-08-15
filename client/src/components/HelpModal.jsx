import React, { useEffect } from 'react';

const HelpModal = ({ isOpen, onClose }) => {
  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6" aria-labelledby="help-modal" role="dialog" aria-modal="true">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-md transition-opacity duration-300"
        onClick={onClose}
        aria-hidden="true"
      ></div>

      {/* Modal */}
      <div className="relative w-full max-w-2xl max-h-[85vh] bg-[#0A0A0A]/90 backdrop-blur-2xl border border-white/10 rounded-2xl shadow-[0_0_50px_rgba(139,92,246,0.15)] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-300">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
            </div>
            <h2 className="text-xl font-bold text-white tracking-tight">Help & Support</h2>
          </div>
          <button 
            onClick={onClose}
            className="interactive text-zinc-400 hover:text-white transition-colors p-1"
            aria-label="Close"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
          </button>
        </div>

        {/* Content (Scrollable) */}
        <div className="p-6 overflow-y-auto hidden-scrollbar flex-1 space-y-8">
          
          <section>
            <h3 className="text-sm font-bold text-primary uppercase tracking-wider mb-3 flex items-center gap-2">
              <span className="text-lg">👋</span> Getting Started
            </h3>
            <div className="bg-white/5 border border-white/5 rounded-xl p-4 text-zinc-300 text-sm leading-relaxed">
              Welcome to RAATI! To begin, navigate to the <strong>Resume</strong> workspace and upload your PDF resume. Our AI will automatically parse, index, and analyze your experience to tailor future mock interviews specifically to your background.
            </div>
          </section>

          <section>
            <h3 className="text-sm font-bold text-[#3b82f6] uppercase tracking-wider mb-3 flex items-center gap-2">
              <span className="text-lg">📄</span> Resume Analysis
            </h3>
            <div className="bg-white/5 border border-white/5 rounded-xl p-4 text-zinc-300 text-sm leading-relaxed">
              Once uploaded, your resume is scored out of 100%. This score reflects ATS-readiness, impact phrasing, and completeness. You can view detailed feedback and extracted data in the <strong>Analysis</strong> workspace.
            </div>
          </section>

          <section>
            <h3 className="text-sm font-bold text-emerald-400 uppercase tracking-wider mb-3 flex items-center gap-2">
              <span className="text-lg">🎤</span> Mock Interview
            </h3>
            <div className="bg-white/5 border border-white/5 rounded-xl p-4 text-zinc-300 text-sm leading-relaxed space-y-3">
              <p>Practice for your next big role in the <strong>Mock Interview</strong> workspace. Click "New Session" in the sidebar to start.</p>
              <ul className="list-disc pl-5 space-y-1 text-zinc-400">
                <li><strong>Text Mode:</strong> Type your answers at your own pace.</li>
                <li><strong>Voice Mode:</strong> Speak naturally. Ensure your microphone permissions are granted.</li>
                <li><strong>Settings:</strong> Adjust duration (5-30 mins) and difficulty in your Account Settings.</li>
              </ul>
            </div>
          </section>

          <section>
            <h3 className="text-sm font-bold text-amber-400 uppercase tracking-wider mb-3 flex items-center gap-2">
              <span className="text-lg">📊</span> Understanding Scores
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-white/5 border border-white/5 rounded-xl p-4">
                <div className="text-white font-bold mb-1 text-sm">Resume Score</div>
                <div className="text-zinc-400 text-xs">Measures the structural quality and impact of your uploaded PDF.</div>
              </div>
              <div className="bg-white/5 border border-white/5 rounded-xl p-4">
                <div className="text-white font-bold mb-1 text-sm">Interview Score</div>
                <div className="text-zinc-400 text-xs">Evaluates communication, relevance, and confidence during sessions.</div>
              </div>
            </div>
          </section>

          <section>
            <h3 className="text-sm font-bold text-pink-400 uppercase tracking-wider mb-3 flex items-center gap-2">
              <span className="text-lg">❓</span> FAQ
            </h3>
            <div className="space-y-2">
              <details className="bg-white/5 border border-white/5 rounded-xl group">
                <summary className="p-4 cursor-pointer font-medium text-sm text-zinc-200 select-none flex justify-between items-center interactive">
                  How is my data stored?
                  <svg className="w-4 h-4 text-zinc-500 group-open:rotate-180 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
                </summary>
                <div className="px-4 pb-4 pt-0 text-xs text-zinc-400 leading-relaxed">
                  Your resumes and interview transcripts are securely stored and tied to your Clerk account. You can request deletion at any time via Settings.
                </div>
              </details>
              <details className="bg-white/5 border border-white/5 rounded-xl group">
                <summary className="p-4 cursor-pointer font-medium text-sm text-zinc-200 select-none flex justify-between items-center interactive">
                  Can I change the interview difficulty?
                  <svg className="w-4 h-4 text-zinc-500 group-open:rotate-180 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
                </summary>
                <div className="px-4 pb-4 pt-0 text-xs text-zinc-400 leading-relaxed">
                  Yes! Click the Settings gear icon in the top right to configure default interview difficulty and mode.
                </div>
              </details>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-white/10 bg-black/40 shrink-0 flex items-center justify-between">
          <div className="text-xs text-zinc-500">
            Need more help?
          </div>
          <button className="interactive bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-lg text-xs font-bold transition-colors flex items-center gap-2">
            <span className="text-base">💬</span> Contact Support
          </button>
        </div>

      </div>
    </div>
  );
};

export default HelpModal;
