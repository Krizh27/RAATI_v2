import React from 'react';
import Interactive3DCard from './Interactive3DCard';

export default function HeroSection({ setView, setIsDemoOpen, resumeAnalysis, resumeIndexed }) {
  const handleInterviewClick = () => {
    if (!resumeIndexed) {
      setView('resume');
    } else {
      setView('interview');
    }
  };

  return (
    <div className="w-full">
      <div className="grid lg:grid-cols-2 gap-8 items-center">
        {/* Left Column: Hero Text */}
        <div className="flex flex-col justify-center hero-content min-w-0">
          <h1 className="font-hero text-[clamp(2rem,3.6vw,3.4rem)] mb-4 select-none">
            <span className="block text-white">YOUR RESUME.</span>
            <span className="block"><span className="text-[#10B981]">YOUR</span> <span className="text-white">INTERVIEW.</span></span>
            <span className="block"><span className="text-[#8B5CF6]">YOUR</span> <span className="text-white">NEXT</span></span>
            <span className="block text-white">OPPORTUNITY.</span>
          </h1>

          <p className="font-sans font-medium text-zinc-400 text-sm sm:text-base max-w-md mb-6 leading-[1.5]">
            Analyze your resume, discover your strengths, and practice personalized mock interviews with an AI-powered career assistant.
          </p>

          <div className="flex flex-wrap items-center gap-4 p-2 -m-2 relative z-50 font-sans">
            <button
              type="button"
              onClick={handleInterviewClick}
              className="interactive bg-primary hover:bg-primary/90 text-white px-6 py-3 rounded-full font-semibold text-xs sm:text-sm flex items-center gap-2 transition-all hover:shadow-[0_0_25px_rgba(139,92,246,0.4)] cursor-pointer"
            >
              Start Mock Interview
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg>
            </button>
            <button
              type="button"
              onClick={() => setIsDemoOpen(true)}
              className="interactive bg-black/60 border border-white/15 text-white px-6 py-3 rounded-full font-semibold text-xs sm:text-sm flex items-center gap-2 transition-all hover:bg-white/10 cursor-pointer"
            >
              ▶ Watch Demo
            </button>
          </div>
        </div>

        {/* Right Column: 3D Interactive Card */}
        <div className="hidden lg:block">
          <Interactive3DCard
            onClick={handleInterviewClick}
            resumeAnalysis={resumeAnalysis}
          />
        </div>
      </div>

      {/* Quick Actions Grid */}
      <div className="mt-8 pb-8">
        <h2 className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <button
            onClick={() => setView('resume')}
            className="interactive glass-card-dark p-4 rounded-2xl border border-white/10 hover:bg-white/10 hover:border-primary/40 transition-all flex items-center justify-between group cursor-pointer text-left"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center text-base font-bold group-hover:scale-110 transition-transform">📄</div>
              <div>
                <p className="text-xs sm:text-sm font-bold text-white">Upload Resume</p>
                <p className="text-[11px] text-zinc-500">Analyze PDF & Extract Skills</p>
              </div>
            </div>
            <span className="text-zinc-500 group-hover:text-primary group-hover:translate-x-1 transition-all text-sm">→</span>
          </button>

          <button
            onClick={handleInterviewClick}
            className="interactive glass-card-dark p-4 rounded-2xl border border-white/10 hover:bg-white/10 hover:border-secondary/40 transition-all flex items-center justify-between group cursor-pointer text-left"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-9 h-9 rounded-xl bg-secondary/10 text-secondary flex items-center justify-center text-base font-bold group-hover:scale-110 transition-transform">🎤</div>
              <div>
                <p className="text-xs sm:text-sm font-bold text-white">AI Interview</p>
                <p className="text-[11px] text-zinc-500">Voice or Text Practice</p>
              </div>
            </div>
            <span className="text-zinc-500 group-hover:text-secondary group-hover:translate-x-1 transition-all text-sm">→</span>
          </button>

          <button
            onClick={() => setView('performance')}
            className="interactive glass-card-dark p-4 rounded-2xl border border-white/10 hover:bg-white/10 hover:border-emerald-500/40 transition-all flex items-center justify-between group cursor-pointer text-left"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center text-base font-bold group-hover:scale-110 transition-transform">📊</div>
              <div>
                <p className="text-xs sm:text-sm font-bold text-white">View Feedback</p>
                <p className="text-[11px] text-zinc-500">Detailed AI Score Report</p>
              </div>
            </div>
            <span className="text-zinc-500 group-hover:text-emerald-400 group-hover:translate-x-1 transition-all text-sm">→</span>
          </button>
        </div>
      </div>
    </div>
  );
}
