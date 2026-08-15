import React, { useState, useEffect } from 'react';

const steps = [
  {
    title: 'Step 1 — Upload Resume',
    description: 'Securely upload your PDF resume. Our system instantly parses and indexes your experience, skills, and background to tailor the interview exclusively to you.',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-primary"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><path d="M12 12v6"/><path d="m9 15 3-3 3 3"/></svg>
    )
  },
  {
    title: 'Step 2 — Choose Mock Interview',
    description: 'Select your target job role and customize the interview format. Whether you want a technical grilling or a behavioral chat, the AI adapts to your needs.',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-secondary"><path d="M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z"/><path d="M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>
    )
  },
  {
    title: 'Step 3 — Start AI Interview',
    description: 'Jump into a high-fidelity mock interview. The AI acts as a professional hiring manager, asking probing questions directly based on the resume you provided.',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-primary"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>
    )
  },
  {
    title: 'Step 4 — Answer Questions',
    description: 'Respond in real-time. Practice articulating your thoughts clearly and confidently while the AI dynamically reacts to your specific answers.',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-secondary"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg>
    )
  },
  {
    title: 'Step 5 — Get AI Feedback',
    description: 'Receive instant, comprehensive feedback including an Interview Score, identified strengths, weaknesses, and actionable suggestions to ace your real interview.',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-primary"><path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/><path d="M8 10h.01"/><path d="M16 10h.01"/></svg>
    )
  }
];

export default function DemoModal({ isOpen, onClose }) {
  const [currentStep, setCurrentStep] = useState(0);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setIsVisible(true);
      setCurrentStep(0);
      document.body.style.overflow = 'hidden';
    } else {
      setTimeout(() => setIsVisible(false), 300);
      document.body.style.overflow = '';
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen && !isVisible) return null;

  const handleNext = () => {
    if (currentStep < steps.length - 1) setCurrentStep((prev) => prev + 1);
  };

  const handlePrev = () => {
    if (currentStep > 0) setCurrentStep((prev) => prev - 1);
  };

  const step = steps[currentStep];

  return (
    <div 
      className={`fixed inset-0 z-[99999] flex items-center justify-center p-4 transition-all duration-300 ${isOpen ? 'opacity-100' : 'opacity-0'}`}
    >
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/80 backdrop-blur-sm" 
        onClick={onClose}
      />

      {/* Modal */}
      <div 
        className={`glass-card-dark border border-white/10 rounded-3xl p-8 max-w-2xl w-full relative transform transition-all duration-300 ${isOpen ? 'scale-100 translate-y-0' : 'scale-95 translate-y-8'}`}
        onClick={(e) => e.stopPropagation()}
      >
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-zinc-500 hover:text-white transition-colors p-2 rounded-full hover:bg-white/10"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        </button>

        <div className="text-center mb-8">
          <h2 className="text-2xl font-extrabold text-white mb-2">How RAATI Works</h2>
          <div className="w-16 h-1 bg-gradient-to-r from-primary to-secondary mx-auto rounded-full"></div>
        </div>

        {/* Step Content */}
        <div className="flex flex-col items-center text-center min-h-[220px] justify-center relative overflow-hidden">
          <div className="mb-6 p-4 rounded-2xl bg-white/5 border border-white/10 shadow-[0_0_30px_rgba(249,115,22,0.1)]">
            {step.icon}
          </div>
          <h3 className="text-xl font-bold text-white mb-3">{step.title}</h3>
          <p className="text-zinc-400 leading-relaxed max-w-lg">
            {step.description}
          </p>
        </div>

        {/* Controls */}
        <div className="flex items-center justify-between mt-10 border-t border-white/10 pt-6">
          <button 
            onClick={handlePrev}
            disabled={currentStep === 0}
            className={`flex items-center gap-2 font-semibold text-sm px-4 py-2 rounded-full transition-all ${currentStep === 0 ? 'opacity-0 pointer-events-none' : 'text-zinc-400 hover:text-white hover:bg-white/10'}`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
            Previous
          </button>

          <div className="text-sm font-bold text-zinc-500">
            <span className="text-white">{currentStep + 1}</span> / {steps.length}
          </div>

          <button 
            onClick={currentStep === steps.length - 1 ? onClose : handleNext}
            className={`flex items-center gap-2 font-bold text-sm px-6 py-2.5 rounded-full transition-all ${currentStep === steps.length - 1 ? 'bg-primary text-white hover:bg-primary/80 shadow-[0_0_15px_rgba(249,115,22,0.3)]' : 'bg-white/10 text-white hover:bg-white/20'}`}
          >
            {currentStep === steps.length - 1 ? 'Close Demo' : 'Next'}
            {currentStep !== steps.length - 1 && (
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
