import { query } from '../client.js';

export async function saveEvaluation(interviewId, evaluationData) {
  const {
    overall_score,
    technical_score,
    problem_solving_score,
    role_alignment_score,
    resume_alignment_score,
    summary,
    strengths,
    areas_to_improve
  } = evaluationData;

  const { rows } = await query(
    `INSERT INTO evaluations (
      interview_id, overall_score, technical_score, problem_solving_score, 
      role_alignment_score, resume_alignment_score, summary, strengths, areas_to_improve
     ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
    [
      interviewId, overall_score, technical_score, problem_solving_score,
      role_alignment_score, resume_alignment_score, 
      JSON.stringify(summary), JSON.stringify(strengths), JSON.stringify(areas_to_improve)
    ]
  );
  return rows[0];
}

export async function saveSkillAssessments(interviewId, assessments) {
  // Simple loop since we don't expect many
  const results = [];
  for (const assessment of assessments) {
    const { skill, status, score, evidence } = assessment;
    const { rows } = await query(
      `INSERT INTO skill_assessments (interview_id, skill, status, score, evidence) 
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [interviewId, skill, status, score, evidence]
    );
    results.push(rows[0]);
  }
  return results;
}

export async function getEvaluation(interviewId) {
  const [evalRes, skillRes] = await Promise.all([
    query('SELECT * FROM evaluations WHERE interview_id = $1', [interviewId]),
    query('SELECT * FROM skill_assessments WHERE interview_id = $1', [interviewId])
  ]);
  
  return {
    evaluation: evalRes.rows[0],
    skillAssessments: skillRes.rows
  };
}
