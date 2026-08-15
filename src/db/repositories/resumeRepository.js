import { query } from '../client.js';

export async function createResume({ clerkUserId, filename, validationStatus, qdrantSessionId }) {
  const { rows } = await query(
    `INSERT INTO resumes (clerk_user_id, filename, validation_status, qdrant_session_id) 
     VALUES ($1, $2, $3, $4) RETURNING *`,
    [clerkUserId, filename, validationStatus, qdrantSessionId]
  );
  return rows[0];
}

export async function getResume(resumeId) {
  const { rows } = await query('SELECT * FROM resumes WHERE id = $1', [resumeId]);
  return rows[0];
}

export async function getResumesByUser(clerkUserId) {
  const { rows } = await query(
    'SELECT * FROM resumes WHERE clerk_user_id = $1 ORDER BY uploaded_at DESC',
    [clerkUserId]
  );
  return rows;
}
