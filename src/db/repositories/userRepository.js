import { query } from '../client.js';

export async function createUser(clerkUserId, plan = 'free') {
  const { rows } = await query(
    `INSERT INTO users (clerk_user_id, plan) 
     VALUES ($1, $2) 
     ON CONFLICT (clerk_user_id) DO UPDATE SET updated_at = CURRENT_TIMESTAMP
     RETURNING *`,
    [clerkUserId, plan]
  );
  return rows[0];
}

export async function getUser(clerkUserId) {
  const { rows } = await query(
    'SELECT * FROM users WHERE clerk_user_id = $1',
    [clerkUserId]
  );
  if (rows.length === 0) {
    // Auto-provision new user with default 'free' plan
    return await createUser(clerkUserId, 'free');
  }
  return rows[0];
}

export async function updateUserPlan(clerkUserId, plan) {
  const { rows } = await query(
    `UPDATE users 
     SET plan = $2, updated_at = CURRENT_TIMESTAMP 
     WHERE clerk_user_id = $1 
     RETURNING *`,
    [clerkUserId, plan]
  );
  if (rows.length === 0) {
    return await createUser(clerkUserId, plan);
  }
  return rows[0];
}
