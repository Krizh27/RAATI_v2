# AI Mock Interviewer — Intelligent Recruitment Assistant

An intelligent, end-to-end recruitment assistant built for modern hiring. This platform simplifies candidate screening by parsing resumes, recommending roles, identifying skill gaps, and conducting AI-powered technical or behavioral mock interviews with detailed feedback.

## Key Features (Hackathon Objectives Achieved)

1. **Extract information from resumes automatically**: Upload a PDF resume; the system parses it and indexes the contents into a vector database (Qdrant) for Retrieval-Augmented Generation (RAG). Includes a 4-stage strict resume validation gate to reject non-resume PDFs.
2. **Recommend relevant job roles**: The AI analyzes the candidate's resume and automatically recommends 3 suitable job roles, instantly auto-filling the company configuration.
3. **Simulate technical and HR interviews**: Configurable mock interviews featuring both **Text Mode** and **Voice Mode** (using OpenAI Whisper STT and TTS). Toggle between Technical and HR/Behavioral personas.
4. **Time-Limited & Custom Duration**: Supports custom interview durations (1–30 minutes) with a real-time countdown timer. Also supports early manual termination with partial interview evaluation.
5. **Identify skill gaps**: Evaluates candidate answers against the specific company requirements and their resume claims. Unassessed skills from early termination are safely marked as NOT ASSESSED without penalization.
6. **Provide personalized improvement suggestions**: Automatically generates a beautifully formatted, downloadable PDF Performance Report highlighting strengths, weaknesses, and recommended next steps.

---

## Tech Stack

- **Frontend**: React, Vite, Tailwind CSS
- **Backend**: Node.js, Express
- **AI & RAG**: OpenAI API (GPT-4o-mini), Qdrant Cloud (Vector DB), pdf-parse
- **Voice**: OpenAI Whisper (`whisper-1`) for STT, `tts-1` for TTS
- **Report Generation**: PDFKit

---

## Setup & Installation

### 1. Configure Environment
Create a `.env` file in the root directory (use `.env.example` as a template):
```env
# OpenAI
OPENAI_API_KEY=your_openai_api_key_here
OPENAI_LLM_MODEL=gpt-4o-mini

# Qdrant Cloud
QDRANT_URL=your_qdrant_cluster_url_here
QDRANT_API_KEY=your_qdrant_api_key_here
QDRANT_COLLECTION=resume_prototype

# Server
PORT=3000
```

### 2. Install Dependencies
You need to install dependencies for both the backend and the frontend.
```bash
# Install backend dependencies
npm install

# Install frontend dependencies
cd client
npm install
```

### 3. Run the Application (Development)
You can run both the Express API and the Vite frontend simultaneously with a single command:
```bash
# From the root directory
npm run dev
```
Visit: [http://localhost:5173](http://localhost:5173) to view the development application.

### 4. Build & Run for Production (Single-Service)
The application is configured to run as a single Web Service in production. The Express backend serves both the API and the compiled React frontend.
```bash
# 1. Build the React frontend
npm run build

# 2. Start the unified production server
npm start
```
Visit: [http://localhost:3000](http://localhost:3000) to view the production application.

*(A `render.yaml` file is also included for zero-config deployment to Render).*

---

## Core Pipeline

1. **Resume Processing**: `PDF → pdf-parse → text chunking → text-embedding-3-small → Qdrant`
2. **Interviewing**: `User Voice/Text → RAG Retrieval → Prompt Engineering → GPT-4o-mini → TTS Audio`
3. **Evaluation**: `Interview Transcript + Company Config → LLM JSON Schema Parsing → PDFKit Report`