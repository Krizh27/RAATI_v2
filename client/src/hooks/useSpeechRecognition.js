import { useState, useRef } from 'react';
import { transcribeAudio } from '../services/api';

export function useSpeechRecognition({ onTranscript }) {
  const [isListening, setIsListening] = useState(false);
  const [micStatus, setMicStatus] = useState('');
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  const startListening = async () => {
    if (isListening) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];

      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '';
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : {});
      
      recorder.addEventListener('dataavailable', e => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      });

      recorder.start(100);
      mediaRecorderRef.current = recorder;
      setIsListening(true);
      setMicStatus('● Recording — release to send');
    } catch (err) {
      setMicStatus(`✗ Microphone error: ${err.message}`);
    }
  };

  const stopListening = () => {
    if (!isListening || !mediaRecorderRef.current) return;
    
    const recorder = mediaRecorderRef.current;
    setIsListening(false);
    setMicStatus('Processing audio…');

    const sttStartTime = Date.now();

    recorder.stop();
    recorder.stream.getTracks().forEach(t => t.stop());

    recorder.addEventListener('stop', async () => {
      const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
      audioChunksRef.current = [];
      const ext = (recorder.mimeType || '').includes('ogg') ? 'ogg' : 'webm';

      try {
        const { transcript } = await transcribeAudio(blob, ext);
        if (!transcript || transcript.trim().length === 0) {
          throw new Error('Empty transcript received. Please speak clearly.');
        }
        setMicStatus('');
        
        const sttLatency = Date.now() - sttStartTime;
        if (onTranscript) onTranscript(transcript, sttLatency);
      } catch (err) {
        setMicStatus(`✗ STT Error: ${err.message}`);
      }
    }, { once: true });
  };

  const cancelListening = () => {
    if (!isListening || !mediaRecorderRef.current) return;
    const recorder = mediaRecorderRef.current;
    setIsListening(false);
    setMicStatus('');
    recorder.stop();
    recorder.stream.getTracks().forEach(t => t.stop());
  };

  return {
    isListening,
    micStatus,
    startListening,
    stopListening,
    cancelListening,
  };
}
