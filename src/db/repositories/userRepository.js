import { query } from '../client.js';

export async function createUser(clerkUserId) {
  const { rows } = await query(
    `INSERT INTO users (clerk_user_id) 
     VALUES ($1) 
     ON CONFLICT (clerk_user_id) DO UPDATE SET updated_at = CURRENT_TIMESTAMP
     RETURNING *`,
    [clerkUserId]
  );
  return rows[0];
}

export async function getUser(clerkUserId) {
  const { rows } = await query(
    'SELECT * FROM users WHERE clerk_user_id = $1',
    [clerkUserId]
  );
  return rows[0];
}
