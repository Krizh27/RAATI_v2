import React, { useState, useEffect } from 'react';
import { gsap } from 'gsap';
import Sidebar from './components/Sidebar';
import CustomCursor from './components/CustomCursor';
import StarBackground from './components/StarBackground';
import ResumePanel from './components/ResumePanel';
import CompanyConfigPanel from './components/CompanyConfigPanel';
import RagPanel from './components/RagPanel';
import InterviewPanel from './components/InterviewPanel';
import FeedbackPanel from './components/FeedbackPanel';
import DemoModal from './components/DemoModal';
import HelpModal from './components/HelpModal';
import HeroSection from './components/HeroSection';
import PricingPanel from './components/PricingPanel';
import { speak, resetSession, startInterview, setAuthTokenProvider, getUserPlanDetails, demoSwitchPlan } from './services/api';
import { SignIn, UserButton, useAuth, useUser } from '@clerk/react';

function App() {
  const [view, setView] = useState('home');
  const [resumeIndexed, setResumeIndexed] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [isBusy, setIsBusy] = useState(false);
  const [status, setStatus] = useState('idle');

  // Modals
  const [isDemoOpen, setIsDemoOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);

  // User Plan & Entitlements state
  const [userPlanDetails, setUserPlanDetails] = useState(null);

  // Interview state
  const [durationMinutes, setDurationMinutes] = useState(15);
  const [messages, setMessages] = useState([]);
  const [mode, setMode] = useState('voice');
  const [interviewActive, setInterviewActive] = useState(false);
  const [ttsUrl, setTtsUrl] = useState(null);
  const [isInterviewCompleted, setIsInterviewCompleted] = useState(false);

  // Clerk Authentication Integration
  const { getToken } = useAuth();
  const { isLoaded, isSignedIn } = useUser();

  const fetchPlanDetails = async () => {
    try {
      const data = await getUserPlanDetails();
      setUserPlanDetails(data);
    } catch (err) {
      console.error('[App] Failed to fetch user plan details:', err);
    }
  };

  useEffect(() => {
    setAuthTokenProvider(() => getToken());
    localStorage.removeItem('raati_resumeIndexed');
    if (isSignedIn) {
      fetchPlanDetails();
    }
  }, [getToken, isSignedIn]);

  // View Switching Animation (GSAP)
  useEffect(() => {
    if (!isSignedIn) return;
    gsap.to('.view-container', {
      opacity: 0,
      autoAlpha: 0,
      duration: 0.25,
      onComplete: () => {
        gsap.set('.view-container', { display: 'none' });
        gsap.set(`#view-${view}`, { display: 'block' });
        gsap.to(`#view-${view}`, { opacity: 1, autoAlpha: 1, duration: 0.35 });
      }
    });
  }, [view, isSignedIn]);

  const appendMessage = (role, text) => {
    setMessages((prev) => [...prev, { role, text }]);
  };

  const handleStartInterview = async () => {
    if (!resumeIndexed || isBusy) return;
    setIsBusy(true);
    setStatus('loading');
    
    let openingText = '';
    try {
      const data = await startInterview(durationMinutes);
      openingText = data.reply || "Hello! Welcome to your mock interview session. Could you start by introducing yourself and giving me an overview of your background?";
    } catch (err) {
      console.error('Failed to start interview on backend:', err);
      setStatus('error');
      setIsBusy(false);
      return;
    }
    
    setInterviewActive(true);
    setIsInterviewCompleted(false);
    setMessages([{ role: 'assistant', text: openingText }]);
    setIsBusy(false);
    setStatus('ready');
    
    if (mode === 'voice') {
      try {
        const audioBlob = await speak(openingText);
        const url = URL.createObjectURL(audioBlob);
        setTtsUrl(url);
      } catch (err) {
        console.error('[TTS] Error', err);
      }
    }
  };

  const handleReset = async () => {
    try {
      await resetSession();
    } catch (err) {
      console.error('Reset error:', err);
    }
    setResumeIndexed(false);
    setSessionId(null);
    setInterviewActive(false);
    setIsInterviewCompleted(false);
    setMessages([]);
  };

  const handleSendText = async (text) => {
    if (!text.trim() || isBusy) return;
    appendMessage('user', text);
    setIsBusy(true);
    setStatus('loading');
    
    try {
      const response = await fetch('/api/interview/message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text })
      });
      const data = await response.json();
      
      if (!response.ok) {
        if (data.error && (data.error.includes('already been completed') || data.error.includes('expired'))) {
          setIsInterviewCompleted(true);
          setInterviewActive(false);
        }
        throw new Error(data.error || 'Failed to get interview response');
      }
      
      const assistantText = data.reply;
      appendMessage('assistant', assistantText);
      setStatus('ready');
      
      const lowerAssistantText = (assistantText || '').toLowerCase();
      const isCompleted = data.isCompleted || 
        lowerAssistantText.includes('completed the interview') || 
        lowerAssistantText.includes('completed your interview') ||
        lowerAssistantText.includes('concludes our interview') ||
        lowerAssistantText.includes('concludes the interview') ||
        lowerAssistantText.includes('thank you for your time') ||
        lowerAssistantText.includes('end of the interview');

      if (isCompleted) {
        setIsInterviewCompleted(true);
        setInterviewActive(false);
      }
      
      if (mode === 'voice') {
        try {
          const audioBlob = await speak(assistantText);
          const url = URL.createObjectURL(audioBlob);
          setTtsUrl(url);
        } catch (err) {
          console.error('[TTS] Error', err);
        }
      }
    } catch (err) {
      if (err.message && (err.message.includes('already been completed') || err.message.includes('expired'))) {
        setIsInterviewCompleted(true);
        setInterviewActive(false);
      } else {
        appendMessage('assistant', `⚠️ Error: ${err.message}`);
      }
      setStatus('error');
    } finally {
      setIsBusy(false);
    }
  };

  if (!isLoaded) {
    return (
      <div className="h-screen w-full bg-[#050505] flex flex-col items-center justify-center gap-4 text-[#8B5CF6] font-mono tracking-widest text-xs">
        <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 p-2 flex items-center justify-center shadow-[0_0_25px_rgba(139,92,246,0.3)] animate-pulse">
          <img src="/logo.png" alt="RAATI Logo" className="w-full h-full object-contain" />
        </div>
        <span>LOADING RAATI SYSTEM...</span>
      </div>
    );
  }

  return (
    <>
      <CustomCursor />
      
      {/* Background Starfield & Northern Lights Ambient Glow */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <StarBackground />
        <video 
          autoPlay 
          loop 
          muted 
          playsInline 
          className="absolute inset-0 w-full h-full object-cover opacity-25"
          preload="auto"
        >
          <source src="/assets/videos/northern-lights.mp4" type="video/mp4" />
        </video>
        <div className="absolute inset-0 bg-gradient-to-r from-[#050505] via-[#050505]/60 to-[#050505]/80"></div>
        <div className="absolute top-[-20%] right-[-10%] w-[650px] h-[650px] bg-primary/25 rounded-full blur-[140px]"></div>
        <div className="absolute bottom-[-20%] left-[-10%] w-[650px] h-[650px] bg-secondary/20 rounded-full blur-[140px]"></div>
      </div>

      {/* Clerk Login Overlay if not signed in */}
      {!isSignedIn && (
        <div className="flex items-center justify-center min-h-screen w-full h-full fixed inset-0 z-[100] bg-black/70 backdrop-blur-md">
          <SignIn routing="hash" />
        </div>
      )}

      {isSignedIn && (
        <>
          <DemoModal isOpen={isDemoOpen} onClose={() => setIsDemoOpen(false)} />
          <HelpModal isOpen={isHelpOpen} onClose={() => setIsHelpOpen(false)} />
          
          <div id="app-container" className="flex h-screen w-full overflow-hidden relative z-10">
            {/* Navigation Sidebar */}
            <Sidebar view={view} setView={setView} userPlan={userPlanDetails?.plan} />
            
            <div className="flex-1 flex flex-col h-full overflow-hidden relative">
              {/* Header Top Bar */}
              <header className="h-[72px] flex items-center justify-between px-8 shrink-0 relative z-50 border-b border-white/5">
                <h2 className="font-hero text-2xl text-white capitalize">{view.replace('-', ' ')}</h2>
                <div className="flex items-center gap-5">
                  {userPlanDetails?.plan && (
                    <div 
                      onClick={() => setView('pricing')}
                      className="interactive text-[11px] font-mono font-bold bg-primary/20 text-primary px-3 py-1 rounded-full border border-primary/30 cursor-pointer hover:bg-primary/30 transition-colors flex items-center gap-1.5"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse"></span>
                      PLAN: {userPlanDetails.plan.name.toUpperCase()}
                    </div>
                  )}
                  <button 
                    onClick={() => setIsHelpOpen(true)} 
                    className="interactive text-zinc-400 hover:text-white transition-colors p-2 rounded-xl hover:bg-white/5"
                    title="Help & Info"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                  </button>
                  <div className="interactive flex items-center justify-center">
                    <UserButton 
                      appearance={{
                        elements: {
                          avatarBox: "w-8 h-8 rounded-full border border-white/20 hover:border-primary transition-colors"
                        }
                      }}
                    />
                  </div>
                </div>
              </header>

              {/* Main View Display Area */}
              <div id="views-container" className="relative flex-1 w-full max-w-[92%] mx-auto overflow-hidden">
                
                {/* 1. HOME VIEW */}
                <div id="view-home" className="view-container absolute inset-0 pt-8 pb-20 overflow-y-auto overflow-x-hidden hidden-scrollbar" style={{ display: 'none' }}>
                  <HeroSection 
                    setView={setView} 
                    setIsDemoOpen={setIsDemoOpen} 
                    resumeAnalysis={null} 
                    resumeIndexed={resumeIndexed}
                  />
                </div>

                {/* 2. SETUP (RESUME / CONFIG) VIEW */}
                <div id="view-resume" className="view-container absolute inset-0 pt-8 pb-20 overflow-y-auto overflow-x-hidden hidden-scrollbar" style={{ display: 'none' }}>
                  <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="flex flex-col gap-6">
                      <ResumePanel isBusy={isBusy} setStatus={setStatus} setResumeIndexed={setResumeIndexed} setSessionId={setSessionId} />
                      <CompanyConfigPanel isBusy={isBusy} setStatus={setStatus} resumeIndexed={resumeIndexed} />
                    </div>
                    <div className="flex flex-col gap-6">
                      <RagPanel isBusy={isBusy} resumeIndexed={resumeIndexed} setStatus={setStatus} />
                      <div className="glass-card-dark p-6 rounded-3xl border border-primary/30 flex flex-col justify-between items-center text-center">
                        <h3 className="text-lg font-bold text-primary mb-2">Ready to Interview?</h3>
                        <p className="text-sm text-zinc-400 mb-4">Make sure your resume is indexed before continuing.</p>
                        <button 
                          onClick={() => setView('interview')} 
                          disabled={!resumeIndexed}
                          className="interactive bg-primary disabled:opacity-50 text-white px-6 py-2.5 rounded-full font-bold w-full hover:scale-105 transition-transform cursor-pointer"
                        >
                          Go to Mock Interview
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3. INTERVIEW VIEW */}
                <div id="view-interview" className="view-container absolute inset-0 pt-4 pb-6 overflow-y-auto overflow-x-hidden hidden-scrollbar" style={{ display: 'none' }}>
                  <InterviewPanel 
                    interviewActive={interviewActive} 
                    isBusy={isBusy} 
                    messages={messages} 
                    mode={mode}
                    setMode={setMode}
                    durationMinutes={durationMinutes}
                    setDurationMinutes={setDurationMinutes}
                    onStart={handleStartInterview} 
                    onReset={handleReset} 
                    onSendText={handleSendText}
                    ttsUrl={ttsUrl}
                    isInterviewCompleted={isInterviewCompleted}
                    setIsInterviewCompleted={setIsInterviewCompleted}
                    onViewFeedback={() => setView('performance')}
                    setLatestEvaluation={() => {}} 
                    setInterviewCount={() => {}}
                    resumeIndexed={resumeIndexed}
                    setView={setView}
                    userPlanDetails={userPlanDetails}
                    onRefreshPlan={fetchPlanDetails}
                  />
                </div>

                {/* 4. PERFORMANCE VIEW */}
                <div id="view-performance" className="view-container absolute inset-0 pt-8 pb-20 overflow-y-auto overflow-x-hidden hidden-scrollbar" style={{ display: 'none' }}>
                  {isInterviewCompleted ? (
                    <FeedbackPanel onRestart={handleReset} />
                  ) : (
                    <div className="flex flex-col items-center justify-center min-h-[60vh] text-zinc-500 text-center">
                      <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mb-4 border border-white/10">
                        <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-zinc-400"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                      </div>
                      <h2 className="text-xl font-bold text-white mb-2">No Evaluation Report Yet</h2>
                      <p className="text-zinc-400 text-sm max-w-sm mb-6">Complete a mock interview session to generate your AI feedback report.</p>
                      <button 
                        onClick={() => setView('interview')}
                        className="interactive bg-primary hover:bg-primary/90 text-white px-6 py-2.5 rounded-full font-bold transition-all hover:scale-105 cursor-pointer"
                      >
                        Start Mock Interview
                      </button>
                    </div>
                  )}
                </div>

                {/* 5. PRICING & PLANS VIEW */}
                <div id="view-pricing" className="view-container absolute inset-0 pt-8 pb-20 overflow-y-auto overflow-x-hidden hidden-scrollbar" style={{ display: 'none' }}>
                  <PricingPanel 
                    userPlan={userPlanDetails?.plan} 
                    usageDetails={userPlanDetails} 
                    onPlanUpdated={(updated) => setUserPlanDetails(updated)} 
                  />
                </div>

              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}

export default App;
