'use strict';

/* ─────────────────────────────────────────────────────────────────────────
   app.js  — AI Mock Interviewer frontend
   Handles: resume upload, RAG test, text interview, mic recording, TTS playback
   ───────────────────────────────────────────────────────────────────────── */

// ── DOM References ────────────────────────────────────────────────────────
const dropZone         = document.getElementById('drop-zone');
const resumeFileInput  = document.getElementById('resume-file');
const resumeFileName   = document.getElementById('resume-file-name');
const indexBtn         = document.getElementById('index-btn');
const indexSpinner     = document.getElementById('index-spinner');
const resumeStatus     = document.getElementById('resume-status');

const ragQuestion      = document.getElementById('rag-question');
const ragBtn           = document.getElementById('rag-btn');
const ragDebug         = document.getElementById('rag-debug');
const ragDebugBody     = document.getElementById('rag-debug-body');
const quickBtns        = document.querySelectorAll('.quick-btn');

const startBtn         = document.getElementById('start-btn');
const resetBtn         = document.getElementById('reset-btn');

const conversationEl   = document.getElementById('conversation');

const micBtn           = document.getElementById('mic-btn');
const textInput        = document.getElementById('text-input');
const sendBtn          = document.getElementById('send-btn');

const transcriptDisplay = document.getElementById('transcript-display');
const transcriptText    = document.getElementById('transcript-text');
const micStatus         = document.getElementById('mic-status');

const ttsPlayer        = document.getElementById('tts-player');
const statusDot        = document.getElementById('status-dot');

// ── State ─────────────────────────────────────────────────────────────────
let selectedFile    = null;
let resumeIndexed   = false;
let interviewActive = false;
let mediaRecorder   = null;
let audioChunks     = [];
let isRecording     = false;
let isBusy          = false;  // prevent overlapping requests

// ── Utility: set status dot ───────────────────────────────────────────────
function setDot(state) {
  statusDot.className = 'status-dot ' + state;
}

// ── Utility: show/hide status box ─────────────────────────────────────────
function showStatus(el, message, type = 'info') {
  el.textContent = message;
  el.className   = `status-box ${type}`;
  el.classList.remove('hidden');
}

// ── Utility: append a message bubble to conversation ─────────────────────
function appendMessage(role, text) {
  // Remove empty state if present
  const empty = conversationEl.querySelector('.empty-state');
  if (empty) empty.remove();

  const wrapper = document.createElement('div');
  wrapper.className = `message ${role}`;

  const roleLabel = document.createElement('div');
  roleLabel.className = 'message-role';
  roleLabel.textContent = role === 'assistant' ? '🎤 Interviewer' : '🧑 You';

  const bubble = document.createElement('div');
  bubble.className = 'message-bubble';
  bubble.textContent = text;

  wrapper.appendChild(roleLabel);
  wrapper.appendChild(bubble);
  conversationEl.appendChild(wrapper);
  conversationEl.scrollTop = conversationEl.scrollHeight;
}

// ── Utility: add a "thinking" indicator ──────────────────────────────────
function appendThinking() {
  const wrapper = document.createElement('div');
  wrapper.className = 'message assistant';
  wrapper.id = 'thinking-msg';

  const roleLabel = document.createElement('div');
  roleLabel.className = 'message-role';
  roleLabel.textContent = '🎤 Interviewer';

  const bubble = document.createElement('div');
  bubble.className = 'message-bubble loading-dots';
  bubble.textContent = 'Thinking';

  wrapper.appendChild(roleLabel);
  wrapper.appendChild(bubble);
  conversationEl.appendChild(wrapper);
  conversationEl.scrollTop = conversationEl.scrollHeight;
}

function removeThinking() {
  const el = document.getElementById('thinking-msg');
  if (el) el.remove();
}

// ── Resume: file selection ────────────────────────────────────────────────
dropZone.addEventListener('click', () => resumeFileInput.click());
dropZone.addEventListener('keydown', e => {
  if (e.key === 'Enter' || e.key === ' ') resumeFileInput.click();
});

dropZone.addEventListener('dragover', e => {
  e.preventDefault();
  dropZone.classList.add('drag-over');
});
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
dropZone.addEventListener('drop', e => {
  e.preventDefault();
  dropZone.classList.remove('drag-over');
  const file = e.dataTransfer.files[0];
  if (file && file.type === 'application/pdf') setSelectedFile(file);
  else showStatus(resumeStatus, 'Please drop a PDF file.', 'error');
});

resumeFileInput.addEventListener('change', () => {
  const file = resumeFileInput.files[0];
  if (file) setSelectedFile(file);
});

function setSelectedFile(file) {
  selectedFile = file;
  resumeFileName.textContent = `📎 ${file.name}`;
  resumeFileName.classList.remove('hidden');
  indexBtn.disabled = false;
  resumeStatus.classList.add('hidden');
}

// ── Resume: index ─────────────────────────────────────────────────────────
indexBtn.addEventListener('click', async () => {
  if (!selectedFile || isBusy) return;

  isBusy = true;
  indexBtn.disabled = true;
  indexSpinner.classList.remove('hidden');
  setDot('loading');
  showStatus(resumeStatus, 'Extracting PDF and indexing into Qdrant…', 'info');

  const formData = new FormData();
  formData.append('resume', selectedFile);

  try {
    const res  = await fetch('/api/resume/upload', { method: 'POST', body: formData });
    const data = await res.json();

    if (!res.ok) throw new Error(data.error || 'Upload failed');

    resumeIndexed = true;
    showStatus(
      resumeStatus,
      `✓ ${data.message}\nSession: ${data.sessionId}`,
      'success'
    );
    setDot('ready');

    // Unlock RAG and interview controls
    ragQuestion.disabled = false;
    ragBtn.disabled      = false;
    startBtn.disabled    = false;

  } catch (err) {
    showStatus(resumeStatus, `✗ ${err.message}`, 'error');
    setDot('error');
  } finally {
    isBusy = false;
    indexBtn.disabled = false;
    indexSpinner.classList.add('hidden');
  }
});

// ── RAG Test ──────────────────────────────────────────────────────────────
ragBtn.addEventListener('click', runRagTest);
ragQuestion.addEventListener('keydown', e => { if (e.key === 'Enter') runRagTest(); });

quickBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    ragQuestion.value = btn.dataset.q;
    runRagTest();
  });
});

async function runRagTest() {
  const question = ragQuestion.value.trim();
  if (!question || isBusy) return;

  isBusy = true;
  ragBtn.disabled = true;
  ragBtn.textContent = '…';
  setDot('loading');

  try {
    const res  = await fetch('/api/rag/test', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ question }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'RAG test failed');

    renderRagDebug(data);
    setDot('ready');
  } catch (err) {
    ragDebug.classList.remove('hidden');
    ragDebugBody.innerHTML = `<div style="color:var(--danger)">✗ ${err.message}</div>`;
    setDot('error');
  } finally {
    isBusy = false;
    ragBtn.disabled   = false;
    ragBtn.textContent = 'Ask';
  }
}

function renderRagDebug({ question, retrievedChunks, answer }) {
  ragDebug.classList.remove('hidden');

  let html = `<div class="rag-question-label">QUESTION: ${escHtml(question)}</div>`;

  retrievedChunks.forEach((chunk, i) => {
    html += `
      <div class="rag-chunk">
        <div class="rag-chunk-header">
          <span class="rag-chunk-title">RETRIEVED CHUNK ${i + 1}</span>
          <span class="rag-chunk-score">Score: ${chunk.score.toFixed(4)}</span>
        </div>
        <div class="rag-chunk-text">${escHtml(chunk.text)}</div>
      </div>`;
  });

  html += `
    <div class="rag-answer">
      <div class="rag-answer-label">FINAL LLM ANSWER</div>
      <div>${escHtml(answer)}</div>
    </div>`;

  ragDebugBody.innerHTML = html;
  ragDebugBody.scrollTop = 0;
}

// ── Interview: start ──────────────────────────────────────────────────────
startBtn.addEventListener('click', () => {
  if (!resumeIndexed) return;

  interviewActive = true;
  startBtn.disabled = true;
  micBtn.disabled   = false;
  textInput.disabled = false;
  sendBtn.disabled   = false;
  textInput.focus();

  // Clear conversation and add opening message
  conversationEl.innerHTML = '';
  appendMessage('assistant', 'Hello! I\'ve reviewed your resume. Let\'s begin the interview. Could you start by giving me a brief introduction of yourself and your background?');

  // Auto-speak the opening
  speak('Hello! I\'ve reviewed your resume. Let\'s begin the interview. Could you start by giving me a brief introduction of yourself and your background?');
});

// ── Interview: reset ──────────────────────────────────────────────────────
resetBtn.addEventListener('click', async () => {
  await fetch('/api/interview/reset', { method: 'POST' });

  // Reset state
  resumeIndexed   = false;
  interviewActive = false;
  selectedFile    = null;
  isBusy          = false;
  isRecording     = false;

  // Reset UI
  conversationEl.innerHTML = '<div class="empty-state">Upload a resume, index it, then start the interview.</div>';
  resumeStatus.classList.add('hidden');
  ragDebug.classList.add('hidden');
  transcriptDisplay.classList.add('hidden');
  micStatus.classList.add('hidden');
  resumeFileName.classList.add('hidden');
  resumeFileInput.value = '';

  indexBtn.disabled    = true;
  ragQuestion.disabled = true;
  ragBtn.disabled      = true;
  startBtn.disabled    = true;
  micBtn.disabled      = true;
  textInput.disabled   = true;
  sendBtn.disabled     = true;

  ragQuestion.value = '';
  textInput.value   = '';
  ragDebugBody.innerHTML = '';

  ttsPlayer.pause();
  ttsPlayer.src = '';

  setDot('');
  showStatus(resumeStatus, 'Session reset. Upload a new resume to begin.', 'info');
  resumeStatus.classList.remove('hidden');
});

// ── Interview: send text message ──────────────────────────────────────────
sendBtn.addEventListener('click', sendTextMessage);
textInput.addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendTextMessage();
  }
});

async function sendTextMessage() {
  const text = textInput.value.trim();
  if (!text || isBusy) return;
  textInput.value = '';
  await sendInterviewMessage(text);
}

// ── Core: send a message through the interview engine ────────────────────
async function sendInterviewMessage(userText) {
  if (isBusy) return;
  isBusy = true;

  appendMessage('user', userText);
  appendThinking();
  setDot('loading');

  try {
    const res  = await fetch('/api/interview/message', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ message: userText }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Interview error');

    removeThinking();
    appendMessage('assistant', data.reply);

    // Speak the reply via TTS
    await speak(data.reply);

    setDot('ready');
  } catch (err) {
    removeThinking();
    appendMessage('assistant', `⚠️ Error: ${err.message}`);
    setDot('error');
  } finally {
    isBusy = false;
  }
}

// ── TTS: speak ────────────────────────────────────────────────────────────
async function speak(text) {
  try {
    const res = await fetch('/api/interview/speak', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ text }),
    });

    if (!res.ok) {
      const err = await res.json();
      console.error('[TTS] Error:', err.error);
      return;
    }

    const blob      = await res.blob();
    const audioUrl  = URL.createObjectURL(blob);
    ttsPlayer.src   = audioUrl;
    await ttsPlayer.play();
  } catch (err) {
    console.error('[TTS] Playback error:', err);
  }
}

// ── STT: microphone recording ─────────────────────────────────────────────
micBtn.addEventListener('mousedown',  startRecording);
micBtn.addEventListener('touchstart', startRecording, { passive: true });
micBtn.addEventListener('mouseup',    stopRecording);
micBtn.addEventListener('touchend',   stopRecording);
// Safety: stop if mouse leaves the button while pressed
micBtn.addEventListener('mouseleave', () => { if (isRecording) stopRecording(); });

async function startRecording(e) {
  e.preventDefault();
  if (isBusy || isRecording) return;

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    audioChunks  = [];

    // Prefer webm; fall back to whatever the browser supports
    const mimeType = MediaRecorder.isTypeSupported('audio/webm')
      ? 'audio/webm'
      : '';

    mediaRecorder = new MediaRecorder(stream, mimeType ? { mimeType } : {});
    mediaRecorder.addEventListener('dataavailable', e => {
      if (e.data.size > 0) audioChunks.push(e.data);
    });

    mediaRecorder.start(100); // collect chunks every 100ms
    isRecording = true;
    micBtn.classList.add('recording');

    micStatus.textContent = '● Recording — release to send';
    micStatus.classList.remove('hidden');
    transcriptDisplay.classList.add('hidden');
  } catch (err) {
    micStatus.textContent = `✗ Microphone error: ${err.message}`;
    micStatus.classList.remove('hidden');
  }
}

async function stopRecording() {
  if (!isRecording || !mediaRecorder) return;
  isRecording = false;
  micBtn.classList.remove('recording');
  micStatus.textContent = 'Processing audio…';

  mediaRecorder.stop();
  // Stop all tracks so the mic indicator goes off in the browser
  mediaRecorder.stream.getTracks().forEach(t => t.stop());

  mediaRecorder.addEventListener('stop', async () => {
    const blob = new Blob(audioChunks, { type: mediaRecorder.mimeType || 'audio/webm' });
    audioChunks = [];

    // Determine file extension from mimeType
    const ext = (mediaRecorder.mimeType || '').includes('ogg') ? 'ogg' : 'webm';

    await transcribeAndSend(blob, ext);
    micStatus.classList.add('hidden');
  }, { once: true });
}

async function transcribeAndSend(audioBlob, ext = 'webm') {
  isBusy = true;
  setDot('loading');

  try {
    // 1. Transcribe
    const formData = new FormData();
    formData.append('audio', audioBlob, `recording.${ext}`);

    const sttRes  = await fetch('/api/interview/transcribe', {
      method: 'POST',
      body:   formData,
    });
    const sttData = await sttRes.json();
    if (!sttRes.ok) throw new Error(sttData.error || 'Transcription failed');

    const transcript = sttData.transcript;
    if (!transcript || transcript.trim().length === 0) {
      throw new Error('Empty transcript received. Please speak clearly.');
    }

    // 2. Show transcript
    transcriptText.textContent = transcript;
    transcriptDisplay.classList.remove('hidden');

    // 3. Send to interview engine
    isBusy = false; // sendInterviewMessage will set it again
    await sendInterviewMessage(transcript);
  } catch (err) {
    appendMessage('assistant', `⚠️ STT Error: ${err.message}`);
    setDot('error');
    isBusy = false;
  }
}

// ── Utility: escape HTML ──────────────────────────────────────────────────
function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/\n/g, '<br>');
}
