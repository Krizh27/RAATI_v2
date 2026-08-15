import React, { useRef, useState } from 'react';
import { uploadResume } from '../services/api';

export default function ResumePanel({ isBusy, setStatus, setResumeIndexed, setSessionId }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [message, setMessage] = useState('');
  const [msgType, setMsgType] = useState(''); // 'info', 'success', 'error'
  const [uploadStatus, setUploadStatus] = useState('IDLE');
  const fileInputRef = useRef(null);

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file && file.type === 'application/pdf') {
      setSelectedFile(file);
      setMessage('');
    } else {
      setMessage('Please drop a PDF file.');
      setMsgType('error');
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      setMessage('');
    }
  };

  const handleIndex = async () => {
    if (!selectedFile || isBusy) return;
    setStatus('loading');
    setUploadStatus('VALIDATING');
    setMessage('Validating document...');
    setMsgType('info');

    try {
      const data = await uploadResume(selectedFile);
      setUploadStatus('INDEXED');
      setResumeIndexed(true);
      setSessionId(data.sessionId);
      setMessage(`✓ Resume verified\n✓ Resume ready for indexing\nSession: ${data.sessionId}`);
      setMsgType('success');
      setStatus('ready');
    } catch (err) {
      console.error('Upload Error:', err, err.code);
      setUploadStatus(err.code || 'FAILED');
      
      let friendlyMessage = err.message;
      if (err.code === 'INVALID_FILE') {
        friendlyMessage = 'Please upload a PDF resume.';
      } else if (err.code === 'PDF_READ_ERROR') {
        friendlyMessage = 'This PDF could not be read. Please upload a text-based resume PDF.';
      } else if (err.code === 'NOT_RESUME') {
        friendlyMessage = 'This document does not appear to be a candidate resume. Please upload your resume/CV.';
      }

      setMessage(`✗ ${friendlyMessage}`);
      setMsgType('error');
      setStatus('error');
    }
  };

  return (
    <section className="glass-card-dark p-8 rounded-3xl border border-white/5 relative overflow-hidden group">
      <div className="absolute top-4 right-4 opacity-5 group-hover:opacity-10 transition-opacity pointer-events-none">
          <svg xmlns="http://www.w3.org/2000/svg" width="72" height="72" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg>
      </div>

      <div className="relative z-10">
        <h2 className="text-xl font-bold text-white mb-2 flex items-center gap-3">
          Upload Resume
        </h2>
        <p className="text-zinc-400 text-sm mb-6">Drop your PDF resume below for AI analysis.</p>

        <div
          className={`border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all duration-300 mb-6 ${
            isDragOver ? 'border-primary bg-primary/10' : 'border-white/10 hover:border-primary/50 hover:bg-white/5'
          }`}
          role="button"
          tabIndex="0"
          onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click(); }}
        >
          <div className="pointer-events-none flex flex-col items-center">
            <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-4">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-zinc-400"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg>
            </div>
            <p className="text-sm font-medium text-white mb-1">Click to browse or drag and drop</p>
            <p className="text-xs text-zinc-500">PDF files only (Max 5MB)</p>
          </div>
          <input type="file" accept="application/pdf" className="opacity-0 w-0 h-0 absolute inset-0 z-[-1]" ref={fileInputRef} onChange={handleFileChange} />
        </div>

        {selectedFile && (
          <div className="text-[13px] text-primary bg-primary/10 border border-primary/20 rounded-lg py-3 px-4 mb-4 font-medium flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg>
            <span className="truncate">{selectedFile.name}</span>
          </div>
        )}

        <div className="text-[11px] text-zinc-500 mb-3 font-mono uppercase tracking-wider text-center">
          Status: {uploadStatus}
        </div>

        <button
          type="button"
          onClick={handleIndex}
          disabled={!selectedFile || isBusy}
          className="interactive w-full bg-gradient-to-r from-primary to-secondary text-white py-3.5 px-6 rounded-xl font-bold flex items-center justify-center gap-2 transition-all hover:scale-[1.02] hover:shadow-[0_0_15px_rgba(249,115,22,0.4)] disabled:opacity-50 disabled:hover:scale-100 disabled:hover:shadow-none cursor-pointer"
        >
          {isBusy && (uploadStatus === 'VALIDATING' || uploadStatus === 'INDEXING') && (
            <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          )}
          Validate & Index Resume
        </button>

        {message && (
          <div className={`mt-4 p-4 rounded-xl text-sm font-medium whitespace-pre-wrap break-all ${
            msgType === 'success' ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400' :
            msgType === 'error' ? 'bg-red-500/10 border border-red-500/20 text-red-400' :
            'bg-primary/10 border border-primary/20 text-primary'
          }`}>
            {message}
          </div>
        )}
      </div>
    </section>
  );
}
