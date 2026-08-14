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
    <div className="text-text-2 transition-colors duration-250">
      <p className="text-[12px] font-mono mb-4 text-text-3">
        Test resume retrieval functionality.
      </p>

      <div className="flex gap-2 mb-3">
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') handleTest(); }}
          placeholder="e.g. What projects are mentioned?"
          disabled={!resumeIndexed || isBusy}
          className="flex-1 bg-bg-0 border border-app-border rounded-none text-text-1 py-2 px-3 font-mono text-[12px] outline-none transition-colors duration-200 focus:border-accent disabled:opacity-50 disabled:cursor-not-allowed placeholder:text-text-3"
        />
        <button
          onClick={() => handleTest()}
          disabled={!resumeIndexed || isBusy}
          className="py-2 px-4 border border-app-border bg-bg-1 hover:border-accent hover:text-accent disabled:opacity-40 text-[12px] font-mono uppercase tracking-widest text-text-2 transition-colors cursor-pointer"
        >
          {isBusy && !ragData && !error ? '...' : 'Ask'}
        </button>
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        {QUICK_TESTS.map(({ label, q }) => (
          <button
            key={label}
            onClick={() => { setQuestion(q); handleTest(q); }}
            disabled={!resumeIndexed || isBusy}
            className="border border-app-border bg-bg-0 text-text-3 text-[11px] font-mono py-1 px-2 hover:border-text-2 hover:text-text-1 transition-colors disabled:opacity-40"
          >
            {label}
          </button>
        ))}
      </div>

      {(ragData || error) && (
        <div className="bg-bg-0 border border-app-border mt-4">
          <div className="p-3 font-mono text-[11px] leading-[1.6] max-h-[440px] overflow-y-auto">
            {error ? (
              <div className="text-danger">✗ {error}</div>
            ) : ragData ? (
              <>
                <div className="text-text-1 font-semibold mb-3">Q: {ragData.question}</div>
                {ragData.retrievedChunks?.map((chunk, i) => (
                  <div key={i} className="border-l border-accent pl-3 mb-4">
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-accent text-[10px] tracking-widest">CHUNK {i + 1}</span>
                      <span className="text-text-3 text-[10px]">Score: {chunk.score.toFixed(4)}</span>
                    </div>
                    <div className="text-text-2 whitespace-pre-wrap break-words">{chunk.text}</div>
                  </div>
                ))}
                <div className="border border-success/30 bg-success/5 p-3 text-success mt-4">
                  <div className="font-bold text-[10px] uppercase tracking-widest mb-1.5">FINAL LLM ANSWER</div>
                  <div>{ragData.answer}</div>
                </div>
              </>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
