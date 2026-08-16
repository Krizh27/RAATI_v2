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
      <div className="flex-1 flex flex-col items-center justify-center bg-bg-1 border border-app-border rounded-[20px] p-8 max-w-[800px] mx-auto w-full mt-6">
        <h2 className="text-xl font-semibold text-danger mb-4">Evaluation Error</h2>
        <p className="text-text-2 mb-6">{error}</p>
        <button onClick={onRestart} className="bg-bg-3 border border-app-border text-text-1 py-2 px-6 rounded-sm">Restart Interview</button>
      </div>
    );
  }

  if (!evalData) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-bg-1 border border-app-border rounded-[20px] p-12 max-w-[800px] mx-auto w-full mt-6 text-center">
        <div className="w-10 h-10 border-4 border-accent border-t-transparent rounded-full animate-spin mb-4 mx-auto"></div>
        <h2 className="text-lg font-semibold text-text-1">Analyzing your interview...</h2>
        <p className="text-text-3 mt-2">Generating your comprehensive performance report.</p>
      </div>
    );
  }

  const { overallScore, performanceLabel, criteria, summary, strengths, areasForImprovement, skillGaps, nextSteps, interviewStats } = evalData;

  const getScoreColor = (score) => {
    if (score >= 80) return 'text-green-500';
    if (score >= 60) return 'text-yellow-500';
    return 'text-danger';
  };

  const getProgressColor = (score) => {
    if (score >= 80) return 'bg-green-500';
    if (score >= 60) return 'bg-yellow-500';
    return 'bg-danger';
  };

  return (
    <div className="flex-1 overflow-y-auto bg-bg-0 pb-12 w-full max-w-[1000px] mx-auto fade-up">
      <div className="bg-bg-1 border border-app-border p-8 rounded-b-[20px] shadow-sm mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-text-1 mb-1">Interview Performance Report</h1>
          <p className="text-text-3 text-sm">
            {interviewStats ? `${interviewStats.questionsAsked} Questions Asked` : 'Interview Completed'} • {new Date().toLocaleDateString()}
          </p>
        </div>
        <a 
          href={getPdfDownloadUrl()}
          download
          className="bg-accent hover:bg-accent-h text-white font-semibold py-2 px-6 rounded-sm shadow-btn transition-colors inline-flex items-center gap-2"
        >
          📄 Download PDF
        </a>
      </div>

      <div className="px-6 grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-8 items-start">
        <div className="flex flex-col gap-8">
          
          {/* Summary */}
          <section className="bg-bg-1 border border-app-border rounded-[20px] p-6">
            <h2 className="text-[13px] font-bold uppercase tracking-wider text-text-3 mb-3">Overall Summary</h2>
            <p className="text-text-1 text-[15px] leading-relaxed">{summary}</p>
          </section>

          {/* Criteria Breakdown */}
          <section>
            <h2 className="text-[14px] font-bold uppercase tracking-wider text-text-2 mb-4">Score Breakdown</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Object.entries(criteria || {}).map(([key, crit]) => (
                <div key={key} className="bg-bg-1 border border-app-border rounded-lg p-5">
                  <div className="flex justify-between items-start mb-2">
                    <span className="font-semibold text-text-1 capitalize">{key.replace(/([A-Z])/g, ' $1').trim()}</span>
                    <span className={`font-bold ${getScoreColor(crit.score)}`}>{crit.score}/100</span>
                  </div>
                  <div className="w-full bg-bg-3 h-1.5 rounded-full mb-3">
                    <div className={`h-1.5 rounded-full ${getProgressColor(crit.score)}`} style={{ width: `${crit.score}%` }}></div>
                  </div>
                  <p className="text-[12px] text-text-3">{crit.summary}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Strengths & Weaknesses */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <section className="bg-bg-1 border border-app-border rounded-[20px] p-6 border-t-4 border-t-green-500">
              <h2 className="text-[14px] font-bold uppercase tracking-wider text-text-2 mb-4">Your Strengths</h2>
              <ul className="flex flex-col gap-4">
                {(strengths || []).map((s, i) => (
                  <li key={i}>
                    <div className="font-semibold text-[14px] text-text-1 mb-1">✓ {s.title}</div>
                    <p className="text-[13px] text-text-3 ml-4">{s.description}</p>
                  </li>
                ))}
              </ul>
            </section>

            <section className="bg-bg-1 border border-app-border rounded-[20px] p-6 border-t-4 border-t-danger">
              <h2 className="text-[14px] font-bold uppercase tracking-wider text-text-2 mb-4">What You Can Improve</h2>
              <ul className="flex flex-col gap-4">
                {(areasForImprovement || []).map((a, i) => (
                  <li key={i}>
                    <div className="font-semibold text-[14px] text-text-1 mb-1">↗ {a.title}</div>
                    <p className="text-[13px] text-text-3 ml-4 mb-1"><strong>Why:</strong> {a.description}</p>
                    <p className="text-[13px] text-accent ml-4"><strong>How:</strong> {a.recommendation}</p>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>

        {/* Sidebar */}
        <div className="flex flex-col gap-6">
          <section className="bg-bg-1 border border-app-border rounded-[20px] p-8 text-center flex flex-col items-center justify-center">
            <h2 className="text-[13px] font-bold uppercase tracking-wider text-text-3 mb-2">Overall Score</h2>
            <div className={`text-6xl font-black mb-2 ${getScoreColor(overallScore)}`}>{overallScore}</div>
            <div className="text-[15px] font-semibold text-text-1 uppercase tracking-widest">{performanceLabel}</div>
          </section>

          {interviewStats && interviewStats.completionReason && interviewStats.completionReason !== 'safety_limit' && (
            <section className="bg-bg-1 border border-app-border rounded-[20px] p-6 border-l-4 border-l-warn">
              <h2 className="text-[13px] font-bold uppercase tracking-wider text-text-2 mb-3">Interview Status</h2>
              <div className="flex flex-col gap-2">
                <div className="flex justify-between items-center border-b border-app-border pb-2">
                  <span className="text-[13px] font-semibold text-text-3 uppercase">Status</span>
                  <span className="text-[14px] font-bold text-text-1">
                    {interviewStats.completionReason === 'manual' ? 'Completed Early' : 'Time Expired'}
                  </span>
                </div>
                <div className="flex justify-between items-center border-b border-app-border pb-2">
                  <span className="text-[13px] font-semibold text-text-3 uppercase">Duration</span>
                  <span className="text-[14px] font-medium text-text-1">
                    {Math.floor(interviewStats.durationSeconds / 60)}m {interviewStats.durationSeconds % 60}s
                  </span>
                </div>
                <div className="flex justify-between items-center border-b border-app-border pb-2">
                  <span className="text-[13px] font-semibold text-text-3 uppercase">Answered</span>
                  <span className="text-[14px] font-medium text-text-1">{interviewStats.answersSubmitted}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[13px] font-semibold text-text-3 uppercase">Coverage</span>
                  <span className="text-[14px] font-medium text-warn">
                    {interviewStats.questionsAsked ? `${Math.round((interviewStats.answersSubmitted / interviewStats.questionsAsked) * 100)}%` : 'Partial'}
                  </span>
                </div>
              </div>
            </section>
          )}

          <section className="bg-bg-1 border border-app-border rounded-[20px] p-6">
            <h2 className="text-[13px] font-bold uppercase tracking-wider text-text-3 mb-4">Skill Alignment</h2>
            <ul className="flex flex-col gap-3">
              {(skillGaps || []).map((gap, i) => {
                let icon = '○';
                let color = 'text-text-3';
                if (gap.status === 'demonstrated') { icon = '✓'; color = 'text-green-500'; }
                else if (gap.status === 'partially_demonstrated') { icon = '△'; color = 'text-yellow-500'; }
                else if (gap.status === 'demonstrated_but_missing_from_resume') { icon = '✦'; color = 'text-accent'; }
                else if (gap.status === 'NOT_ASSESSED') { icon = '?'; color = 'text-text-4'; }
                
                return (
                  <li key={i} className="flex gap-3 items-start border-b border-app-border pb-3 last:border-0 last:pb-0">
                    <span className={`mt-0.5 ${color}`}>{icon}</span>
                    <div>
                      <div className="text-[14px] font-semibold text-text-1 mb-0.5">{gap.skill}</div>
                      <div className="text-[11px] text-text-3 uppercase tracking-wider">{gap.status.replace(/_/g, ' ')}</div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="bg-bg-1 border border-app-border rounded-[20px] p-6">
            <h2 className="text-[13px] font-bold uppercase tracking-wider text-text-3 mb-4">Recommended Next Steps</h2>
            <ul className="flex flex-col gap-2 list-disc list-inside text-[13px] text-text-2">
              {(nextSteps || []).map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ul>
          </section>

          <button onClick={onRestart} className="w-full bg-bg-2 hover:bg-bg-3 border border-app-border text-text-1 font-semibold py-3 px-4 rounded-sm transition-colors">
            Start New Interview
          </button>
        </div>
      </div>
    </div>
  );
}
