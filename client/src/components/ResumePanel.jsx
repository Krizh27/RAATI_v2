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

  const handleClear = () => {
    setSelectedFile(null);
    setUploadStatus('IDLE');
    setResumeIndexed(false);
    setSessionId(null);
    setMessage('');
    setMsgType('');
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
    <div className="bg-bg-1 border border-app-border p-6 transition-colors duration-250">
      <h2 className="text-[12px] font-mono tracking-widest text-text-2 mb-5 flex items-center gap-2 uppercase">
        Resume Configuration
      </h2>

      {!selectedFile ? (
        <div 
          onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={handleDrop}
          className={`
            border border-dashed p-8 text-center transition-all duration-200 
            ${isDragOver ? 'border-accent bg-accent/5' : 'border-text-3 hover:border-text-2 hover:bg-bg-2'}
            ${isBusy ? 'opacity-50 pointer-events-none' : ''}
          `}
        >
          <div className="text-text-3 mb-3 text-2xl">📄</div>
          <p className="text-[14px] font-medium text-text-1 mb-1">
            Drop your resume PDF here
          </p>
          <p className="text-[12px] text-text-3 mb-4">or click to browse files</p>
          
          <input
            type="file"
            accept="application/pdf"
            onChange={(e) => setSelectedFile(e.target.files[0])}
            className="hidden"
            id="resume-upload"
            ref={fileInputRef}
          />
          <label 
            htmlFor="resume-upload"
            className="inline-block py-2 px-4 border border-app-border text-[12px] font-mono uppercase tracking-widest cursor-pointer hover:border-text-2 hover:text-text-1 transition-colors bg-bg-2 text-text-2"
          >
            Browse Files
          </label>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          <div className="flex items-center justify-between bg-bg-2 border border-app-border p-3">
            <div className="flex items-center gap-3 overflow-hidden">
              <span className="text-[16px]">📄</span>
              <span className="text-[13px] font-medium text-text-1 truncate" title={selectedFile.name}>
                {selectedFile.name}
              </span>
            </div>
            {uploadStatus === 'INDEXED' && (
              <span className="text-success text-[12px] font-mono flex items-center gap-1.5 whitespace-nowrap">
                <span className="w-1.5 h-1.5 bg-success rounded-full"></span> INDEXED
              </span>
            )}
          </div>

          <div className="flex flex-col gap-2.5">
            {uploadStatus !== 'INDEXED' && (
              <button 
                onClick={handleIndex}
                disabled={isBusy}
                className="w-full py-2.5 bg-bg-2 border border-accent text-accent font-mono text-[12px] uppercase tracking-widest hover:bg-accent hover:text-bg-0 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center gap-2"
              >
                {isBusy ? 'Indexing...' : 'Index for Interview'}
              </button>
            )}

            <button 
              onClick={handleClear}
              disabled={isBusy}
              className="w-full py-2 border border-app-border text-text-3 font-mono text-[12px] uppercase tracking-widest hover:border-danger hover:text-danger hover:bg-danger/5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {message && (
        <div className={`mt-5 p-3 text-[12px] font-mono whitespace-pre-wrap border ${
          msgType === 'success' ? 'bg-success/10 border-success text-success' :
          msgType === 'error' ? 'bg-danger/10 border-danger text-danger' :
          'bg-accent/10 border-accent text-accent'
        }`}>
          {message}
        </div>
      )}
    </div>
  );
}
