-- Users
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  clerk_user_id VARCHAR(255) UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Resumes
CREATE TABLE IF NOT EXISTS resumes (
  id SERIAL PRIMARY KEY,
  clerk_user_id VARCHAR(255) NOT NULL,
  filename VARCHAR(255),
  validation_status VARCHAR(50),
  qdrant_session_id VARCHAR(255),
  uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_user FOREIGN KEY (clerk_user_id) REFERENCES users (clerk_user_id) ON DELETE CASCADE
);

-- Interviews
CREATE TABLE IF NOT EXISTS interviews (
  id SERIAL PRIMARY KEY,
  clerk_user_id VARCHAR(255) NOT NULL,
  resume_id INTEGER,
  role VARCHAR(255),
  interview_mode VARCHAR(50), -- text, voice
  configured_duration_seconds INTEGER,
  actual_duration_seconds INTEGER,
  status VARCHAR(50) DEFAULT 'created', -- created, active, completed, failed
  completion_reason VARCHAR(100), -- time_expired, manual, safety_limit
  overall_score INTEGER,
  started_at TIMESTAMP,
  completed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_user FOREIGN KEY (clerk_user_id) REFERENCES users (clerk_user_id) ON DELETE CASCADE,
  CONSTRAINT fk_resume FOREIGN KEY (resume_id) REFERENCES resumes (id) ON DELETE SET NULL
);

-- Messages
CREATE TABLE IF NOT EXISTS messages (
  id SERIAL PRIMARY KEY,
  interview_id INTEGER NOT NULL,
  role VARCHAR(50) NOT NULL, -- user, assistant
  content TEXT NOT NULL,
  sequence_number INTEGER NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_interview FOREIGN KEY (interview_id) REFERENCES interviews (id) ON DELETE CASCADE
);

-- Evaluations
CREATE TABLE IF NOT EXISTS evaluations (
  id SERIAL PRIMARY KEY,
  interview_id INTEGER UNIQUE NOT NULL,
  overall_score INTEGER,
  technical_score INTEGER,
  problem_solving_score INTEGER,
  role_alignment_score INTEGER,
  resume_alignment_score INTEGER,
  summary JSONB,
  strengths JSONB,
  areas_to_improve JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_interview FOREIGN KEY (interview_id) REFERENCES interviews (id) ON DELETE CASCADE
);

-- Skill Assessments
CREATE TABLE IF NOT EXISTS skill_assessments (
  id SERIAL PRIMARY KEY,
  interview_id INTEGER NOT NULL,
  skill VARCHAR(255) NOT NULL,
  status VARCHAR(100) NOT NULL, -- demonstrated, partially_demonstrated, not_demonstrated, not_assessed
  score INTEGER,
  evidence TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_interview FOREIGN KEY (interview_id) REFERENCES interviews (id) ON DELETE CASCADE
);

-- Usage
CREATE TABLE IF NOT EXISTS usage (
  id SERIAL PRIMARY KEY,
  clerk_user_id VARCHAR(255) NOT NULL,
  usage_date DATE NOT NULL,
  text_interviews INTEGER DEFAULT 0,
  voice_interviews INTEGER DEFAULT 0,
  voice_seconds INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(clerk_user_id, usage_date),
  CONSTRAINT fk_user FOREIGN KEY (clerk_user_id) REFERENCES users (clerk_user_id) ON DELETE CASCADE
);

-- Indexes
CREATE INDEX idx_users_clerk_id ON users(clerk_user_id);
CREATE INDEX idx_resumes_clerk_id ON resumes(clerk_user_id);
CREATE INDEX idx_interviews_clerk_id ON interviews(clerk_user_id);
CREATE INDEX idx_interviews_resume_id ON interviews(resume_id);
CREATE INDEX idx_interviews_user_created ON interviews(clerk_user_id, created_at DESC);
CREATE INDEX idx_messages_interview_id ON messages(interview_id);
CREATE INDEX idx_evaluations_interview_id ON evaluations(interview_id);
CREATE INDEX idx_skill_assessments_interview_id ON skill_assessments(interview_id);
CREATE INDEX idx_usage_user_date ON usage(clerk_user_id, usage_date);
