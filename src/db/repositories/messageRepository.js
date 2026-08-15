import { query } from '../client.js';

export async function saveMessage({ interviewId, role, content, sequenceNumber }) {
  const { rows } = await query(
    `INSERT INTO messages (interview_id, role, content, sequence_number) 
     VALUES ($1, $2, $3, $4) RETURNING *`,
    [interviewId, role, content, sequenceNumber]
  );
  return rows[0];
}

export async function getMessagesByInterview(interviewId) {
  const { rows } = await query(
    'SELECT * FROM messages WHERE interview_id = $1 ORDER BY sequence_number ASC',
    [interviewId]
  );
  return rows;
}
