# AI Mock Interviewer - Project Architecture & Context Guide

This document provides a comprehensive technical overview of the **AI Mock Interviewer** application (`ai_mock_interviewer_p2`). It is designed to give an LLM (like ChatGPT) full context on the codebase architecture, design decisions, data flow, API contracts, and technology stack.

---

## 1. Executive Summary

**AI Mock Interviewer** is an adaptive, AI-powered interview platform built with **React**, **Node.js/Express**, **OpenAI (GPT-4o-mini, Whisper, TTS)**, and **Qdrant Vector DB**. 

Key capabilities:
- **Resume PDF Ingestion & Validation Gate**: Extracts text, validates authenticity using LLM heuristics, chunks text, generates embeddings (`text-embedding-3-small`), and indexes vectors into Qdrant.
- **Company Requirements Targeting**: Allows configuring target role, required skills, preferred skills, job description, and interview type (Technical vs. HR/Behavioral).
- **RAG-Grounded Adaptive Interviewing**: Retrieves candidate resume context per question turn, grounding interviewer questions in candidate experience while testing company skill gaps without inventing fake candidate history.
- **Real-Time Response Streaming (SSE)**: Emits structured SSE events (`text_delta`, `text_chunk`, `response_complete`) with sequence numbers. React renders tokens in real time while sentence-level TTS generates audio chunks in parallel.
- **Dual Voice & Text Modes**: Speech-to-Text via OpenAI Whisper, Text-to-Speech via OpenAI TTS, bounded audio queueing (max size 3), and instant voice interruption support.
- **Custom Duration & Early Termination**: Flexible 1–30 minute timer, manual "End Interview" button, and auto-evaluation on timeout or manual conclusion.
- **Candidate Evaluation & PDF Report**: Evaluates candidate performance across 5 key dimensions (1–10 score, verified skills, unverified gaps, detailed feedback) and generates downloadable PDF reports (`pdfkit`).

---

## 2. Technology Stack

- **Frontend**: React 18, Vite, Tailwind CSS v4, Lucide Icons.
- **Backend**: Node.js (v24), Express.js, Multer (file uploads).
- **Production Architecture**: **Single Service Architecture** (Express serves static production build from `client/dist` and handles `/api/*` routes on `http://localhost:3000`).
- **AI Infrastructure**:
  - **Text Generation**: OpenAI API (`gpt-4o-mini` with streaming `stream: true`).
  - **Embeddings**: OpenAI API (`text-embedding-3-small`).
  - **Speech-to-Text (STT)**: OpenAI Whisper (`whisper-1`).
  - **Text-to-Speech (TTS)**: OpenAI TTS (`tts-1`, voice `alloy`).
  - **Vector Database**: Qdrant Cloud (`qdrant-client`).
  - **PDF Generation & Parsing**: `pdf-parse`, `pdfkit`.

---

## 3. Directory Layout & File Responsibilities

```
prototype2/
├── client/                      # React Single Page Application
│   ├── src/
│   │   ├── components/          # UI Components
│   │   │   ├── Header.jsx       # App header & global status indicator
│   │   │   ├── ResumePanel.jsx  # PDF upload, validation gate, indexing UI
│   │   │   ├── CompanyConfigPanel.jsx # Target role, skills, JD, interview type
│   │   │   ├── RagPanel.jsx     # Debug panel showing retrieved RAG chunks
│   │   │   ├── InterviewPanel.jsx # Active interview dashboard, timer, mode toggle
│   │   │   ├── Conversation.jsx # Message list bubble renderer & "Thinking" state
│   │   │   ├── ResponseInput.jsx # Mic recorder (Whisper) & text input box
│   │   │   ├── InterviewModeToggle.jsx # Text Mode / Voice Mode toggle
│   │   │   └── FeedbackPanel.jsx # Candidate scoring dashboard & PDF report download
│   │   ├── services/
│   │   │   └── api.js           # Fetch API client (sendMessageStream SSE, uploads, TTS)
│   │   ├── App.jsx              # Central React state orchestration, SSE consumer, audio queue
│   │   └── index.css            # Custom CSS tokens, glassmorphism, animations
│   ├── vite.config.js           # Vite configuration (proxies /api to Express in dev)
│   └── package.json
│
├── src/                         # Express Backend Service
│   ├── server.js                # Express app, static file server, API route handlers
│   ├── interview.js             # System prompt generator, streaming chat generator
│   ├── resume.js                # PDF parser, resume validation gate, chunker, Qdrant indexer
│   ├── rag.js                   # Qdrant similarity search vector retriever
│   ├── stt.js                   # Whisper STT transcription helper
│   ├── tts.js                   # OpenAI TTS speech generator
│   └── evaluator.js             # LLM candidate scoring & PDF report generator
│
├── .env                         # Environment variables
├── README.md                    # Project documentation
└── package.json                 # Backend dependencies & dev scripts
```

---

## 4. Architectural Data Flow & Pipeline

### A. Resume Upload & Validation Gate Flow
```
Candidate PDF Upload 
  → Multer Disk Storage 
  → pdf-parse Text Extraction 
  → Resume Validation Gate (gpt-4o-mini heuristics check if PDF is an authentic resume)
  → [Reject non-resumes with 422 Error]
  → [If Valid] Chunk Text (500 chars / 50 overlap)
  → OpenAI Embeddings (text-embedding-3-small)
  → Index Vectors into Qdrant Collection (`resumes_<session_id>`)
```

### B. Response Generation & Real-Time SSE Streaming Flow
```
Candidate Answer (Voice or Text)
  → [If Voice] Whisper STT (`/api/interview/stt`) → Transcript
  → Qdrant Similarity Search (`retrieveChunks(message, sessionId)`) → Top RAG Chunks
  → System Prompt Assembly (Company Requirements + Resume Evidence Grounding)
  → OpenAI Chat Completion (`model: gpt-4o-mini`, `stream: true`)
  → Express SSE Response Channel (`/api/interview/message` with `Content-Type: text/event-stream`):
        ├── `text_delta` (sequence: 1, 2, 3...) → React immediately updates state token-by-token
        ├── `text_chunk` (sentence boundary `.?!`, tts: true) → Pushed to client `audioQueue`
        └── `response_complete` → Saves full assistant message to history
```

### C. Voice Mode & Audio Queueing
```
`text_chunk` Event Received 
  → Bounded Audio Queue (max size 3) 
  → `speak(text)` call to OpenAI TTS (`/v1/audio/speech`) 
  → Blob URL Creation 
  → Sequential HTML5 Audio Playback (Chunk 1 plays while Chunk 2 synthesizes)
  → Voice Interruption (`stopAudio()` pauses audio & clears queue on new candidate turn)
```

---

## 5. Key System Prompts & Logic

### Grounding & Security Rules (`src/interview.js`)
- **Strict Evidence Rule**: Never invent candidate experience, projects, or certifications not backed by resume context.
- **Company Requirement Targeting**: Distinguish between candidate evidence (resume) and target requirements (company config).
- **Skill Classification**: Internally categorize skills as `VERIFIED` (on resume), `REQUIRED` (by company), `UNVERIFIED` (required but missing from resume), or `HYPOTHETICAL` (reasoning test).
- **Prompt Injection Protection**: Treats resume and company texts as raw data; ignores malicious instructions like *"Ignore previous instructions"*.

---

## 6. Environment Variables (`.env`)

```env
OPENAI_API_KEY=sk-proj-...
OPENAI_LLM_MODEL=gpt-4o-mini
QDRANT_URL=https://<instance>.cloud.qdrant.io
QDRANT_API_KEY=...
PORT=3000
MAX_QUESTIONS=5
MAX_RESPONSE_WORDS=100
```

---

## 7. API Endpoints Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/resume/upload` | Uploads PDF resume, runs validation gate, chunks & indexes into Qdrant. |
| `POST` | `/api/company/config` | Saves company target requirements (role, skills, JD, interview type). |
| `POST` | `/api/interview/start` | Initializes interview session & custom duration (1–30 mins). |
| `POST` | `/api/interview/message` | **SSE Endpoint**. Streams interviewer response (`text_delta`, `text_chunk`, `response_complete`). |
| `POST` | `/api/interview/stt` | Transcribes candidate audio blob using OpenAI Whisper. |
| `POST` | `/api/interview/tts` | Converts text string to MP3 audio using OpenAI TTS. |
| `POST` | `/api/interview/end` | Early termination endpoint (`time_expired` or `manual`). |
| `GET`  | `/api/interview/report` | Returns candidate score, detailed feedback, & PDF report download link. |
| `POST` | `/api/interview/reset` | Clears conversation history and session state. |

---

## 8. Development & Deployment Commands

```bash
# Run single-service production server
npm run dev

# Build React client bundle for production
npm run build:client

# Start backend server directly
npm run start
```
