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
  
  // Audio Timing Refs
  const isPlayingAudioRef = React.useRef(false);
  const audioObjRef = React.useRef(null);

  const stopAudio = () => {
    if (audioObjRef.current) {
      audioObjRef.current.pause();
      audioObjRef.current = null;
    }
    isPlayingAudioRef.current = false;
  };
  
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

  const handleSendText = async (text, sttLatency = 0) => {
    if (isBusy) return;
    
    // Stop any currently playing audio on new candidate response (Voice Interruption)
    stopAudio();
    
    setIsBusy(true);
    setStatus('loading');
    appendMessage('user', text);

    const requestStartTime = Date.now();

    try {
      // 1. Call normal LLM API
      const data = await sendMessage(text);
      const gptCompleteTime = Date.now();
      const gptLatency = gptCompleteTime - requestStartTime;
      
      const assistantText = data.reply || '';
      
      // Update UI with full text
      setMessages(prev => [...prev, { role: 'assistant', text: assistantText }]);
      setStatus('ready');

      if (data && data.isCompleted) {
        setIsInterviewCompleted(true);
      }

      // 2. TTS
      if (mode === 'voice' && assistantText) {
        const ttsStartTime = Date.now();
        const audioBlob = await speak(assistantText);
        const ttsCompleteTime = Date.now();
        const ttsLatency = ttsCompleteTime - ttsStartTime;
        
        const url = URL.createObjectURL(audioBlob);
        const audio = new Audio(url);
        audioObjRef.current = audio;
        isPlayingAudioRef.current = true;
        
        audio.onended = () => {
          isPlayingAudioRef.current = false;
          audioObjRef.current = null;
          URL.revokeObjectURL(url);
        };
        
        audio.onerror = (e) => {
          console.error('[AUDIO] Playback error', e);
          isPlayingAudioRef.current = false;
          audioObjRef.current = null;
        };

        const playPromise = audio.play();
        if (playPromise !== undefined) {
          playPromise.then(() => {
            const playbackStartTime = Date.now();
            const playbackLatency = playbackStartTime - ttsCompleteTime;
            const totalLatency = (sttLatency > 0 ? sttLatency : 0) + gptLatency + ttsLatency + playbackLatency;
            
            console.log('\n[VOICE LATENCY]');
            console.log(`STT: ${sttLatency > 0 ? sttLatency : 0} ms`);
            console.log(`GPT: ${gptLatency} ms`);
            console.log(`TTS: ${ttsLatency} ms`);
            console.log(`Playback startup: ${playbackLatency} ms`);
            console.log(`TOTAL: ${totalLatency} ms\n`);
          }).catch(e => {
            console.error('[AUDIO] Playback start error', e);
          });
        }
      }

    } catch (err) {
      console.error('[INTERVIEW] Error:', err);
      setMessages(prev => [...prev, { role: 'assistant', text: `⚠️ Error: ${err.message}` }]);
      setStatus('error');
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="min-h-screen technical-grid">
      <Header status={status} />
      
      <main className="max-w-[1400px] mx-auto py-8 px-8 pb-[100px] grid grid-cols-1 xl:grid-cols-[380px_1fr] gap-8 items-start">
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
        </aside>

        <div className="flex flex-col gap-6 w-full">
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

          {resumeIndexed && (
            <details className="mt-4 border border-app-border bg-bg-0/50">
              <summary className="p-3 text-[11px] font-mono tracking-widest text-text-3 cursor-pointer hover:text-text-2 hover:bg-bg-1 transition-colors select-none">
                ADVANCED: RAG DEBUG
              </summary>
              <div className="p-4 border-t border-app-border">
                <RagPanel 
                  isBusy={isBusy} 
                  resumeIndexed={resumeIndexed} 
                  setStatus={setStatus} 
                />
              </div>
            </details>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
