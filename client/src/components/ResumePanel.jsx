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
    <section className="bg-bg-1 border border-app-border rounded-[20px] p-6 shadow-card transition-colors duration-250 focus-within:border-border-h">
      <h2 className="text-[14px] font-semibold uppercase tracking-widest text-text-2 mb-4 flex items-center gap-2">
        <span className="text-[16px]">📄</span> Resume
      </h2>

      <div
        className={`border-2 border-dashed rounded-[14px] p-8 text-center cursor-pointer transition-colors duration-250 mb-[14px] ${
          isDragOver ? 'border-accent bg-accent/5' : 'border-app-border hover:border-accent hover:bg-accent/5'
        }`}
        role="button"
        tabIndex="0"
        onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click(); }}
      >
        <div className="pointer-events-none">
          <span className="text-[32px] block mb-2.5">📁</span>
          <p className="text-[14px] font-medium text-text-1">Drop your PDF resume here</p>
          <p className="text-[12px] text-text-3 mt-1">or click to browse</p>
        </div>
        <input type="file" accept="application/pdf" className="hidden" ref={fileInputRef} onChange={handleFileChange} />
      </div>

      {selectedFile && (
        <div className="text-[13px] text-accent-h bg-accent/10 rounded-sm py-2 px-3 mb-3 font-mono break-all">
          📎 {selectedFile.name}
        </div>
      )}

      <div className="text-[11px] text-text-3 mb-2 font-mono uppercase tracking-wider text-center">
        Status: {uploadStatus}
      </div>

      <button
        onClick={handleIndex}
        disabled={!selectedFile || isBusy}
        className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-5 rounded-sm font-sans text-[14px] font-semibold cursor-pointer border-none transition-all duration-200 whitespace-nowrap bg-accent text-white disabled:opacity-40 disabled:cursor-not-allowed hover:not-disabled:bg-accent-h hover:not-disabled:shadow-btn hover:not-disabled:-translate-y-[1px]"
      >
        {isBusy && (uploadStatus === 'VALIDATING' || uploadStatus === 'INDEXING') && (
          <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
        )}
        Validate & Index Resume
      </button>

      {message && (
        <div className={`mt-[14px] p-3 rounded-sm text-[13px] leading-relaxed font-mono whitespace-pre-wrap ${
          msgType === 'success' ? 'bg-success/10 border border-success/25 text-success' :
          msgType === 'error' ? 'bg-danger/10 border border-danger/25 text-danger' :
          'bg-accent/10 border border-accent/25 text-accent-h'
        }`}>
          {message}
        </div>
      )}
    </section>
  );
}
