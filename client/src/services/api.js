let getTokenProvider = null;

export function setAuthTokenProvider(provider) {
  getTokenProvider = provider;
}

async function fetchWithAuth(url, options = {}) {
  const headers = new Headers(options.headers || {});
  
  if (getTokenProvider) {
    try {
      const token = await getTokenProvider();
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
    } catch (err) {
      console.error('Failed to get auth token', err);
    }
  }

  // Remove Content-Type header if sending FormData so browser can set boundary
  if (options.body instanceof FormData) {
    headers.delete('Content-Type');
  }

  return fetch(url, { ...options, headers });
}

export async function uploadResume(file) {
  const formData = new FormData();
  formData.append('resume', file);
  
  const res = await fetchWithAuth('/api/resume/upload', {
    method: 'POST',
    body: formData,
  });
  const data = await res.json();
  if (!res.ok) {
    const err = new Error(data.error || 'Upload failed');
    err.code = data.code || 'FAILED';
    throw err;
  }
  return data;
}

export async function testRag(question) {
  const res = await fetchWithAuth('/api/rag/test', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'RAG test failed');
  return data;
}

export async function resetSession() {
  const res = await fetchWithAuth('/api/interview/reset', { method: 'POST' });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Reset failed');
  return data;
}

export async function sendMessage(message) {
  const res = await fetchWithAuth('/api/interview/message', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Interview error');
  return data;
}

export async function startInterview(durationMinutes) {
  const res = await fetchWithAuth('/api/interview/start', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ durationMinutes }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to start interview');
  return data;
}

export async function endInterview(reason) {
  const res = await fetchWithAuth('/api/interview/end', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to end interview');
  return data;
}

export async function transcribeAudio(audioBlob, ext = 'webm') {
  const formData = new FormData();
  formData.append('audio', audioBlob, `recording.${ext}`);

  const res = await fetchWithAuth('/api/interview/transcribe', {
    method: 'POST',
    body: formData,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Transcription failed');
  return data;
}

export async function speak(text) {
  const res = await fetchWithAuth('/api/interview/speak', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });
  
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'TTS Error');
  }
  
  return await res.blob();
}

export async function saveCompanyConfig(config) {
  const res = await fetchWithAuth('/api/interview/config', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(config),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to save company config');
  return data;
}

export async function generateEvaluation() {
  const res = await fetchWithAuth('/api/interview/evaluate');
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to generate evaluation');
  return data;
}

export async function recommendRoles() {
  const res = await fetchWithAuth('/api/resume/recommend-roles');
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to recommend roles');
  return data;
}

export function getPdfDownloadUrl() {
  return '/api/interview/report/pdf';
}

export async function getUserPlanDetails() {
  const res = await fetchWithAuth('/api/user/plan');
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to fetch plan details');
  return data;
}

export async function demoSwitchPlan(planId) {
  const res = await fetchWithAuth('/api/user/demo-switch-plan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ planId }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to switch demo plan');
  return data;
}

export async function checkRealtimeEntitlement() {
  const res = await fetchWithAuth('/api/user/realtime-check', { method: 'POST' });
  const data = await res.json();
  return data;
}

