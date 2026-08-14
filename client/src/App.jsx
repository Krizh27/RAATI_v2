import React, { useState } from 'react';
import Header from './components/Header';
import ResumePanel from './components/ResumePanel';
import CompanyConfigPanel from './components/CompanyConfigPanel';
import RagPanel from './components/RagPanel';
import InterviewPanel from './components/InterviewPanel';
import FeedbackPanel from './components/FeedbackPanel';
import { sendMessage, speak, resetSession, startInterview, endInterview } from './services/api';

function App() {
  const [resumeIndexed, setResumeIndexed] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [interviewActive, setInterviewActive] = useState(false);
  const [durationMinutes, setDurationMinutes] = useState(10); // Feature: Custom Duration
  const [isBusy, setIsBusy] = useState(false);
  const [messages, setMessages] = useState([]);
  const [status, setStatus] = useState(''); // 'ready', 'loading', 'error', ''
  const [ttsUrl, setTtsUrl] = useState('');
  const [view, setView] = useState('interview'); // 'interview' | 'feedback'
  const [isInterviewCompleted, setIsInterviewCompleted] = useState(false);
  
  // Feature 2: Interview Mode
  const [mode, setMode] = useState('text');

  const appendMessage = (role, text) => {
    setMessages((prev) => [...prev, { role, text }]);
  };

  const handleStartInterview = async () => {
    if (!resumeIndexed || isBusy) return;
    
    setIsBusy(true);
    setStatus('loading');
    
    try {
      await startInterview(durationMinutes);
    } catch (err) {
      console.error('Failed to start interview on backend:', err);
      setStatus('error');
      setIsBusy(false);
      return;
    }
    
    setInterviewActive(true);
    setMessages([]);
    setIsBusy(false);
    setStatus('ready');
    
    const openingText = "Hello! I've reviewed your resume. Let's begin the interview. Could you start by giving me a brief introduction of yourself and your background?";
    appendMessage('assistant', openingText);
    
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
    setIsBusy(false);
    setMessages([]);
    setStatus('');
    setTtsUrl('');
    setView('interview');
    setIsInterviewCompleted(false);
  };

  const handleSendText = async (text) => {
    if (isBusy) return;
    setIsBusy(true);
    setStatus('loading');
    appendMessage('user', text);

    try {
      const data = await sendMessage(text);
      appendMessage('assistant', data.reply);
      
      // Feature 2: Execute TTS ONLY in voice mode
      if (mode === 'voice') {
        try {
          const audioBlob = await speak(data.reply);
          const url = URL.createObjectURL(audioBlob);
          setTtsUrl(url);
        } catch (err) {
          console.error('[TTS] Error', err);
        }
      }
      
      setStatus('ready');

      // The backend instructs the LLM to say "completed the interview" when it reaches the limit.
      // The backend will return isCompleted = true when the maximum question count is reached.
      if (data.isCompleted) {
        setIsInterviewCompleted(true);
      }

    } catch (err) {
      appendMessage('assistant', `⚠️ Error: ${err.message}`);
      setStatus('error');
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <>
      <Header status={status} />
      
      <main className="max-w-[1400px] mx-auto py-7 px-7 pb-[60px] grid grid-cols-1 md:grid-cols-[420px_1fr] gap-6 items-start">
        <aside className="flex flex-col gap-6">
          <ResumePanel 
            isBusy={isBusy} 
            setStatus={setStatus} 
            setResumeIndexed={setResumeIndexed}
            setSessionId={setSessionId}
          />
          <CompanyConfigPanel 
            isBusy={isBusy} 
            setStatus={setStatus} 
            resumeIndexed={resumeIndexed}
          />
          <RagPanel 
            isBusy={isBusy} 
            resumeIndexed={resumeIndexed} 
            setStatus={setStatus} 
          />
        </aside>

        {view === 'interview' ? (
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
          onViewFeedback={() => setView('feedback')}
        />
        ) : (
          <FeedbackPanel onRestart={handleReset} />
        )}
      </main>
    </>
  );
}

export default App;
