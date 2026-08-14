import { OpenAI } from 'openai';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const MODEL  = process.env.OPENAI_LLM_MODEL || 'gpt-4o-mini';

export async function evaluateInterview(history, companyConfig, fullResumeText) {
  const companyContext = companyConfig && companyConfig.role ? `
Company Name: ${companyConfig.companyName || 'Not specified'}
Role: ${companyConfig.role}
Job Description: ${companyConfig.jobDescription || 'Not specified'}
Required Skills: ${companyConfig.requiredSkills ? companyConfig.requiredSkills.join(', ') : 'Not specified'}
Preferred Skills: ${companyConfig.preferredSkills ? companyConfig.preferredSkills.join(', ') : 'Not specified'}
Interview Focus: ${companyConfig.interviewFocus || 'Not specified'}
Specific Instructions: ${companyConfig.specificInstructions || 'Not specified'}
` : 'No specific company requirements provided.';

  // Exclude system prompts from the history to feed to the evaluator
  const conversationString = history
    .filter(m => m.role !== 'system')
    .map(m => `${m.role === 'user' ? 'Candidate' : 'Interviewer'}: ${m.content}`)
    .join('\n\n');

  const systemPrompt = `You are an expert technical interviewer evaluator.
Your job is to evaluate a candidate's performance based on their mock interview.

You will be given:
1. Candidate Resume
2. Company Requirements
3. Interview Transcript (Questions and Answers)

Follow these strict rules:
- Evaluate ONLY based on the provided evidence.
- Do NOT hallucinate skills or claim a candidate has experience with a required skill if it is missing from the resume.
- A missing skill on the resume is "Not Demonstrated" unless clearly demonstrated during the interview answers.
- IMPORTANT: If a required skill is not covered by the conversation (e.g., because the interview completed early), mark it as "NOT ASSESSED". Do NOT assume unasked skills are weaknesses. Do not assign a score of zero to unassessed criteria.
- Return ONLY valid JSON matching the exact schema provided. Do not include markdown code blocks or any conversational text.
- Do NOT include any chain-of-thought or internal reasoning.
- Score criteria from 0 to 100.
- Do NOT calculate the 'overallScore' (leave it as 0) and do NOT set 'performanceLabel' (leave it empty). The backend application will calculate these mathematically.

Output JSON Schema:
{
  "reportTitle": "Interview Performance Report",
  "overallScore": 0,
  "performanceLabel": "",
  "criteria": {
    "technicalKnowledge": { "score": 0, "weight": 25, "summary": "Short evidence-based summary" },
    "problemSolving": { "score": 0, "weight": 25, "summary": "Short evidence-based summary" },
    "roleAlignment": { "score": 0, "weight": 20, "summary": "Short evidence-based summary" },
    "resumeRequirementAlignment": { "score": 0, "weight": 15, "summary": "Short evidence-based summary" },
    "communicationClarity": { "score": 0, "weight": 15, "summary": "Short evidence-based summary" }
  },
  "summary": "2-4 sentence overall summary",
  "strengths": [ { "title": "Strength", "description": "Specific evidence-based strength" } ],
  "areasForImprovement": [ { "title": "Area", "description": "Why it matters", "recommendation": "How to improve" } ],
  "skillGaps": [ { "skill": "Skill name", "status": "demonstrated | partially_demonstrated | not_demonstrated | demonstrated_but_missing_from_resume", "evidence": "Short evidence" } ],
  "nextSteps": [ "Actionable step 1", "Actionable step 2" ]
}`;

  const userMessage = `
--- CANDIDATE RESUME ---
${fullResumeText || 'No resume text available.'}

--- COMPANY REQUIREMENTS ---
${companyContext}

--- INTERVIEW TRANSCRIPT ---
${conversationString}
`;

  try {
    const completion = await openai.chat.completions.create({
      model: MODEL,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage }
      ],
      temperature: 0.2,
      response_format: { type: "json_object" }
    });

    const result = JSON.parse(completion.choices[0].message.content);
    return result;
  } catch (err) {
    console.error('Evaluator LLM error:', err);
    throw new Error('Failed to generate evaluation');
  }
}
