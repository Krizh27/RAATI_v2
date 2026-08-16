import { query } from '../client.js';

export async function recordUsage(clerkUserId, type, incrementValue = 1) {
  // Usage is recorded per UTC date
  const today = new Date().toISOString().split('T')[0];
  
  let updateClause = '';
  if (type === 'text') updateClause = 'text_interviews = usage.text_interviews + $3';
  else if (type === 'voice') updateClause = 'voice_interviews = usage.voice_interviews + $3';
  else if (type === 'voice_seconds') updateClause = 'voice_seconds = usage.voice_seconds + $3';
  else throw new Error('Invalid usage type');

  const { rows } = await query(
    `INSERT INTO usage (clerk_user_id, usage_date, text_interviews, voice_interviews, voice_seconds) 
     VALUES ($1, $2, 
       CASE WHEN $4::text = 'text' THEN $3::integer ELSE 0 END, 
       CASE WHEN $4::text = 'voice' THEN $3::integer ELSE 0 END, 
       CASE WHEN $4::text = 'voice_seconds' THEN $3::integer ELSE 0 END)
     ON CONFLICT (clerk_user_id, usage_date) DO UPDATE SET 
       ${updateClause},
       updated_at = CURRENT_TIMESTAMP
     RETURNING *`,
    [clerkUserId, today, Math.max(1, Math.round(incrementValue)), type]
  );
  return rows[0];
}

export async function getDailyUsage(clerkUserId, dateString) {
  const targetDate = dateString || new Date().toISOString().split('T')[0];
  const { rows } = await query(
    'SELECT * FROM usage WHERE clerk_user_id = $1 AND usage_date = $2',
    [clerkUserId, targetDate]
  );
  if (rows.length === 0) {
    return {
      clerk_user_id: clerkUserId,
      usage_date: targetDate,
      text_interviews: 0,
      voice_interviews: 0,
      voice_seconds: 0
    };
  }
  return rows[0];
}
