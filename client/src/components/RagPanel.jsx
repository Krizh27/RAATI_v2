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
    <section className="bg-bg-1 border border-app-border rounded-[20px] p-6 shadow-card transition-colors duration-250 focus-within:border-border-h">
      <h2 className="text-[14px] font-semibold uppercase tracking-widest text-text-2 mb-4 flex items-center gap-2">
        <span className="text-[16px]">🔍</span> RAG Test
      </h2>
      <p className="text-[13px] text-text-3 -mt-2 mb-4">
        Test that resume retrieval is working before interviewing.
      </p>

      <div className="flex gap-2 mb-3">
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') handleTest(); }}
          placeholder="e.g. What projects are mentioned in the resume?"
          disabled={!resumeIndexed || isBusy}
          className="flex-1 bg-bg-2 border border-app-border rounded-sm text-text-1 py-2.5 px-3.5 font-sans text-[14px] outline-none transition-colors duration-200 focus:border-accent disabled:opacity-50 disabled:cursor-not-allowed placeholder:text-text-3"
        />
        <button
          onClick={() => handleTest()}
          disabled={!resumeIndexed || isBusy}
          className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-sm font-sans text-[14px] font-semibold cursor-pointer border border-app-border transition-all duration-200 whitespace-nowrap bg-bg-3 text-text-1 disabled:opacity-40 disabled:cursor-not-allowed hover:not-disabled:border-accent hover:not-disabled:text-accent-h"
        >
          {isBusy && !ragData && !error ? '…' : 'Ask'}
        </button>
      </div>

      <div className="flex flex-wrap gap-[6px] mb-4">
        {QUICK_TESTS.map(({ label, q }) => (
          <button
            key={label}
            onClick={() => { setQuestion(q); handleTest(q); }}
            disabled={!resumeIndexed || isBusy}
            className="bg-bg-2 border border-app-border rounded-full text-text-2 text-[12px] font-medium py-1 px-3 cursor-pointer transition-all duration-200 font-sans disabled:opacity-40 disabled:cursor-not-allowed hover:not-disabled:border-accent hover:not-disabled:text-accent-h hover:not-disabled:bg-accent/10"
          >
            {label}
          </button>
        ))}
      </div>

      {(ragData || error) && (
        <div className="bg-bg-0 border border-app-border rounded-md overflow-hidden mt-1">
          <div className="bg-bg-3 py-2 px-3.5 text-[11px] font-semibold uppercase tracking-widest text-text-3">
            RAG Debug Output
          </div>
          <div className="p-3.5 font-mono text-[12px] leading-[1.7] max-h-[440px] overflow-y-auto">
            {error ? (
              <div className="text-danger">✗ {error}</div>
            ) : ragData ? (
              <>
                <div className="text-accent-h font-semibold mb-3">QUESTION: {ragData.question}</div>
                {ragData.retrievedChunks?.map((chunk, i) => (
                  <div key={i} className="bg-bg-1 border border-app-border rounded-sm py-2.5 px-3 mb-2.5">
                    <div className="flex justify-between items-center mb-1.5">
                      <span className="text-accent-2 font-semibold text-[11px]">RETRIEVED CHUNK {i + 1}</span>
                      <span className="bg-accent-2/10 text-accent-2 text-[11px] py-[2px] px-2 rounded-full">
                        Score: {chunk.score.toFixed(4)}
                      </span>
                    </div>
                    <div className="text-text-2 whitespace-pre-wrap break-words">{chunk.text}</div>
                  </div>
                ))}
                <div className="bg-success/10 border border-success/20 rounded-sm py-3 px-3.5 text-success mt-1">
                  <div className="font-bold text-[11px] uppercase tracking-widest mb-1.5">FINAL LLM ANSWER</div>
                  <div>{ragData.answer}</div>
                </div>
              </>
            ) : null}
          </div>
        </div>
      )}
    </section>
  );
}
