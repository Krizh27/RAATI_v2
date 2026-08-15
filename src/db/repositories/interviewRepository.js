import { query } from '../client.js';

export async function createInterview({ clerkUserId, resumeId, role, interviewMode, configuredDurationSeconds }) {
  const { rows } = await query(
    `INSERT INTO interviews (clerk_user_id, resume_id, role, interview_mode, configured_duration_seconds, started_at) 
     VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP) RETURNING *`,
    [clerkUserId, resumeId, role, interviewMode, configuredDurationSeconds]
  );
  return rows[0];
}

export async function updateInterview(id, updates) {
  const fields = [];
  const values = [];
  let idx = 1;
  
  for (const [key, value] of Object.entries(updates)) {
    fields.push(`${key} = $${idx}`);
    values.push(value);
    idx++;
  }
  
  if (fields.length === 0) return null;
  values.push(id);
  
  const { rows } = await query(
    `UPDATE interviews SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
    values
  );
  return rows[0];
}

export async function getInterview(id) {
  const { rows } = await query('SELECT * FROM interviews WHERE id = $1', [id]);
  return rows[0];
}

export async function getInterviewsByUser(clerkUserId) {
  const { rows } = await query(
    'SELECT * FROM interviews WHERE clerk_user_id = $1 ORDER BY created_at DESC',
    [clerkUserId]
  );
  return rows;
}
