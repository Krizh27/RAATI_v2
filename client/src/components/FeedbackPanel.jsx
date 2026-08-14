import React, { useEffect, useState } from 'react';
import { generateEvaluation, getPdfDownloadUrl } from '../services/api';

export default function FeedbackPanel({ onRestart }) {
  const [evalData, setEvalData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    generateEvaluation()
      .then(data => setEvalData(data))
      .catch(err => setError(err.message));
  }, []);

  if (error) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-bg-1 border border-app-border p-8 max-w-[800px] mx-auto w-full mt-6">
        <h2 className="text-[14px] font-mono tracking-widest uppercase font-semibold text-danger mb-4">Evaluation Error</h2>
        <p className="text-text-2 mb-6 font-mono text-[12px]">{error}</p>
        <button onClick={onRestart} className="bg-bg-3 border border-app-border text-text-1 font-mono uppercase tracking-widest text-[12px] py-2 px-6">Restart Interview</button>
      </div>
    );
  }

  if (!evalData) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-bg-1 border border-app-border p-12 max-w-[800px] mx-auto w-full mt-6 text-center">
        <div className="text-[24px] mb-4 loading-dots font-mono text-accent">ANALYZING</div>
        <h2 className="text-[12px] font-mono uppercase tracking-widest font-semibold text-text-1">Analyzing your interview</h2>
        <p className="text-text-3 font-mono text-[11px] mt-2 uppercase tracking-widest">Generating report...</p>
      </div>
    );
  }

  const { overallScore, performanceLabel, criteria, summary, strengths, areasForImprovement, skillGaps, nextSteps, interviewStats } = evalData;

  const getScoreColor = (score) => {
    if (score >= 80) return 'text-success';
    if (score >= 60) return 'text-warn';
    return 'text-danger';
  };

  const renderScoreBar = (score) => {
    const totalBlocks = 20;
    const filledBlocks = Math.round((score / 100) * totalBlocks);
    const emptyBlocks = totalBlocks - filledBlocks;
    return '█'.repeat(filledBlocks) + '░'.repeat(emptyBlocks);
  };

  return (
    <div className="flex-1 overflow-y-auto bg-bg-0 pb-12 w-full max-w-[1000px] mx-auto fade-up mt-4">
      <div className="bg-bg-1 border border-app-border p-6 mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-[18px] font-mono tracking-widest uppercase font-bold text-text-1 mb-1">Performance Report</h1>
          <p className="text-text-3 font-mono text-[10px] uppercase tracking-widest">
            {interviewStats ? `${interviewStats.questionsAsked} Questions Asked` : 'Interview Completed'} • {new Date().toLocaleDateString()}
          </p>
        </div>
        <a 
          href={getPdfDownloadUrl()}
          download
          className="bg-accent hover:bg-accent-h text-bg-0 font-mono text-[12px] uppercase tracking-widest font-semibold py-2 px-6 transition-colors inline-flex items-center gap-2"
        >
          Download PDF
        </a>
      </div>

      <div className="px-6 grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-8 items-start">
        <div className="flex flex-col gap-8">
          
          {/* Summary */}
          <section className="bg-bg-1 border border-app-border p-6">
            <h2 className="text-[11px] font-mono font-bold uppercase tracking-widest text-text-3 mb-3">Overall Summary</h2>
            <p className="text-text-1 text-[13px] leading-[1.7]">{summary}</p>
          </section>

          {/* Criteria Breakdown */}
          <section>
            <h2 className="text-[11px] font-mono font-bold uppercase tracking-widest text-text-2 mb-4">Score Breakdown</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Object.entries(criteria || {}).map(([key, crit]) => (
                <div key={key} className="bg-bg-1 border border-app-border p-5">
                  <div className="flex justify-between items-start mb-2">
                    <span className="font-mono text-[11px] font-semibold text-text-1 uppercase tracking-widest">{key.replace(/([A-Z])/g, ' $1').trim()}</span>
                    <span className={`font-mono text-[12px] font-bold ${getScoreColor(crit.score)}`}>{crit.score}/100</span>
                  </div>
                  <div className={`font-mono text-[10px] tracking-[0.2em] mb-3 ${getScoreColor(crit.score)}`}>
                    {renderScoreBar(crit.score)}
                  </div>
                  <p className="text-[12px] text-text-3">{crit.summary}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Strengths & Weaknesses */}
          {/* Strengths & Weaknesses */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <section className="bg-bg-1 border border-app-border p-6 border-t-[3px] border-t-success">
              <h2 className="text-[11px] font-mono font-bold uppercase tracking-widest text-text-2 mb-4">Strengths</h2>
              <ul className="flex flex-col gap-4">
                {(strengths || []).map((s, i) => (
                  <li key={i}>
                    <div className="font-semibold text-[13px] text-text-1 mb-1 font-mono">+ {s.title}</div>
                    <p className="text-[13px] text-text-3 pl-4 border-l border-app-border">{s.description}</p>
                  </li>
                ))}
              </ul>
            </section>

            <section className="bg-bg-1 border border-app-border p-6 border-t-[3px] border-t-danger">
              <h2 className="text-[11px] font-mono font-bold uppercase tracking-widest text-text-2 mb-4">Areas for Improvement</h2>
              <ul className="flex flex-col gap-4">
                {(areasForImprovement || []).map((a, i) => (
                  <li key={i}>
                    <div className="font-semibold text-[13px] text-text-1 mb-1 font-mono">- {a.title}</div>
                    <div className="pl-4 border-l border-app-border flex flex-col gap-1">
                      <p className="text-[12px] text-text-3"><span className="text-text-2 font-mono uppercase text-[10px]">Why:</span> {a.description}</p>
                      <p className="text-[12px] text-accent"><span className="text-accent-h font-mono uppercase text-[10px]">How:</span> {a.recommendation}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>

        {/* Sidebar */}
        <div className="flex flex-col gap-6">
          <section className="bg-bg-1 border border-app-border p-8 text-center flex flex-col items-center justify-center">
            <h2 className="text-[11px] font-mono font-bold uppercase tracking-widest text-text-3 mb-4">Overall Score</h2>
            <div className={`font-mono text-5xl font-bold mb-4 ${getScoreColor(overallScore)}`}>{overallScore}</div>
            <div className="text-[12px] font-mono font-bold text-text-1 uppercase tracking-widest">{performanceLabel}</div>
            <div className={`font-mono text-[10px] tracking-[0.2em] mt-3 ${getScoreColor(overallScore)}`}>
              {renderScoreBar(overallScore)}
            </div>
          </section>

          {interviewStats && interviewStats.completionReason && interviewStats.completionReason !== 'safety_limit' && (
            <section className="bg-bg-1 border border-app-border p-6 border-l-[3px] border-l-warn">
              <h2 className="text-[11px] font-mono font-bold uppercase tracking-widest text-text-2 mb-4">Interview Status</h2>
              <div className="flex flex-col gap-3">
                <div className="flex justify-between items-center border-b border-app-border pb-2">
                  <span className="text-[10px] font-mono text-text-3 uppercase tracking-widest">Status</span>
                  <span className="text-[11px] font-mono font-bold text-text-1 uppercase tracking-widest">
                    {interviewStats.completionReason === 'manual' ? 'Completed Early' : 'Time Expired'}
                  </span>
                </div>
                <div className="flex justify-between items-center border-b border-app-border pb-2">
                  <span className="text-[10px] font-mono text-text-3 uppercase tracking-widest">Duration</span>
                  <span className="text-[11px] font-mono font-medium text-text-1">
                    {Math.floor(interviewStats.durationSeconds / 60)}m {interviewStats.durationSeconds % 60}s
                  </span>
                </div>
                <div className="flex justify-between items-center border-b border-app-border pb-2">
                  <span className="text-[10px] font-mono text-text-3 uppercase tracking-widest">Answered</span>
                  <span className="text-[11px] font-mono font-medium text-text-1">{interviewStats.answersSubmitted}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-mono text-text-3 uppercase tracking-widest">Coverage</span>
                  <span className="text-[11px] font-mono font-medium text-warn">Limited</span>
                </div>
              </div>
            </section>
          )}

          <section className="bg-bg-1 border border-app-border p-6">
            <h2 className="text-[11px] font-mono font-bold uppercase tracking-widest text-text-3 mb-4">Skill Alignment</h2>
            <ul className="flex flex-col gap-3">
              {(skillGaps || []).map((gap, i) => {
                let icon = '○';
                let color = 'text-text-3';
                if (gap.status === 'demonstrated') { icon = '✓'; color = 'text-success'; }
                else if (gap.status === 'partially_demonstrated') { icon = '△'; color = 'text-warn'; }
                else if (gap.status === 'demonstrated_but_missing_from_resume') { icon = '✦'; color = 'text-accent'; }
                else if (gap.status === 'NOT_ASSESSED') { icon = '?'; color = 'text-text-4'; }
                
                return (
                  <li key={i} className="flex gap-3 items-start border-b border-app-border pb-3 last:border-0 last:pb-0">
                    <span className={`mt-0.5 text-[12px] ${color}`}>{icon}</span>
                    <div>
                      <div className="text-[12px] font-mono font-bold text-text-1 mb-0.5">{gap.skill}</div>
                      <div className="text-[10px] font-mono text-text-3 uppercase tracking-widest">{gap.status.replace(/_/g, ' ')}</div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="bg-bg-1 border border-app-border p-6">
            <h2 className="text-[11px] font-mono font-bold uppercase tracking-widest text-text-3 mb-4">Next Steps</h2>
            <ul className="flex flex-col gap-2 list-none text-[12px] text-text-2">
              {(nextSteps || []).map((step, i) => (
                <li key={i} className="flex gap-2">
                  <span className="text-accent">{'>'}</span> {step}
                </li>
              ))}
            </ul>
          </section>

          <button onClick={onRestart} className="w-full bg-bg-2 hover:bg-bg-3 border border-app-border text-text-1 font-mono uppercase tracking-widest text-[12px] font-semibold py-4 transition-colors">
            Start New Interview
          </button>
        </div>
      </div>
    </div>
  );
}
