import React, { useState } from 'react';
import { testRag } from '../services/api';

const QUICK_TESTS = [
  { label: 'Projects', q: 'What projects are mentioned in the resume?' },
  { label: 'Languages', q: 'What programming languages does the candidate know?' },
  { label: 'Experience', q: 'What is the candidate\'s most recent work experience?' },
  { label: 'Education', q: 'What education information is present in the resume?' },
  { label: 'Tech stack', q: 'What technologies were used in the candidate\'s projects?' },
];

export default function RagPanel({ isBusy, resumeIndexed, setStatus }) {
  const [question, setQuestion] = useState('');
  const [ragData, setRagData] = useState(null);
  const [error, setError] = useState('');

  const handleTest = async (q) => {
    const qStr = q || question;
    if (!qStr.trim() || isBusy || !resumeIndexed) return;
    
    setStatus('loading');
    setRagData(null);
    setError('');

    try {
      const data = await testRag(qStr);
      setRagData(data);
      setStatus('ready');
    } catch (err) {
      setError(err.message);
      setStatus('error');
    }
  };

  return (
    <section className="glass-card-dark border border-white/5 rounded-3xl p-6 transition-colors duration-250">
      <h2 className="text-[14px] font-bold uppercase tracking-widest text-zinc-300 mb-2 flex items-center gap-2">
        <span className="text-[16px]">🔍</span> RAG Test
      </h2>
      <p className="text-[13px] text-zinc-500 mb-5">
        Test that resume retrieval is working before interviewing.
      </p>

      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') handleTest(); }}
          placeholder="e.g. What projects are mentioned in the resume?"
          disabled={!resumeIndexed || isBusy}
          className="interactive flex-1 bg-[#151515] border border-white/10 rounded-full text-white py-2.5 px-4 font-sans text-[14px] outline-none transition-colors duration-200 focus:border-primary disabled:opacity-50 disabled:cursor-not-allowed placeholder:text-zinc-600"
        />
        <button
          onClick={() => handleTest()}
          disabled={!resumeIndexed || isBusy}
          className="interactive inline-flex items-center justify-center gap-2 py-2.5 px-6 rounded-full font-sans text-[14px] font-bold cursor-pointer transition-all duration-300 whitespace-nowrap bg-gradient-to-r from-primary to-secondary text-white disabled:opacity-40 hover:not-disabled:scale-105 hover:not-disabled:shadow-[0_0_15px_rgba(249,115,22,0.3)]"
        >
          {isBusy && !ragData && !error ? '…' : 'Ask'}
        </button>
      </div>

      <div className="flex flex-wrap gap-2 mb-5">
        {QUICK_TESTS.map(({ label, q }) => (
          <button
            key={label}
            onClick={() => { setQuestion(q); handleTest(q); }}
            disabled={!resumeIndexed || isBusy}
            className="interactive bg-[#151515] border border-white/10 rounded-full text-zinc-400 text-[12px] font-semibold py-1.5 px-4 cursor-pointer transition-all duration-200 hover:not-disabled:border-primary hover:not-disabled:text-white disabled:opacity-40"
          >
            {label}
          </button>
        ))}
      </div>

      {(ragData || error) && (
        <div className="bg-[#111] border border-white/5 rounded-2xl overflow-hidden mt-2">
          <div className="bg-white/5 py-2 px-4 text-[11px] font-bold uppercase tracking-widest text-zinc-500 border-b border-white/5">
            RAG Debug Output
          </div>
          <div className="p-4 font-mono text-[13px] leading-relaxed max-h-[300px] overflow-y-auto hidden-scrollbar">
            {error ? (
              <div className="text-red-400">✗ {error}</div>
            ) : ragData ? (
              <>
                <div className="text-primary font-bold mb-4">QUESTION: {ragData.question}</div>
                {ragData.retrievedChunks?.map((chunk, i) => (
                  <div key={i} className="bg-white/5 border border-white/10 rounded-xl py-3 px-4 mb-3">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-secondary font-bold text-[11px] tracking-widest">CHUNK {i + 1}</span>
                      <span className="bg-secondary/10 text-secondary text-[11px] py-1 px-2 rounded-full font-bold">
                        Score: {chunk.score.toFixed(4)}
                      </span>
                    </div>
                    <div className="text-zinc-300 whitespace-pre-wrap break-words">{chunk.text}</div>
                  </div>
                ))}
                <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl py-4 px-4 text-emerald-400 mt-2">
                  <div className="font-bold text-[11px] uppercase tracking-widest mb-2">FINAL LLM ANSWER</div>
                  <div className="text-white">{ragData.answer}</div>
                </div>
              </>
            ) : null}
          </div>
        </div>
      )}
    </section>
  );
}
