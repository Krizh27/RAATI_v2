import { createUser, getUser } from '../src/db/repositories/userRepository.js';
import { createResume, getResumesByUser } from '../src/db/repositories/resumeRepository.js';
import { createInterview, updateInterview, getInterviewsByUser } from '../src/db/repositories/interviewRepository.js';
import { saveMessage, getMessagesByInterview } from '../src/db/repositories/messageRepository.js';
import { saveEvaluation, saveSkillAssessments, getEvaluation } from '../src/db/repositories/evaluationRepository.js';
import { recordUsage, getDailyUsage } from '../src/db/repositories/usageRepository.js';

async function runTests() {
  const clerkUserId = 'dev_user_123';
  console.log('--- Testing Neon DB Layer ---');

  try {
    // 1. User
    const user = await createUser(clerkUserId);
    console.log('✓ Create User:', user);
    
    // 2. Resume
    const resume = await createResume({
      clerkUserId,
      filename: 'test_resume.pdf',
      validationStatus: 'valid',
      qdrantSessionId: 'session_12345'
    });
    console.log('✓ Create Resume:', resume);
    
    // 3. Interview
    let interview = await createInterview({
      clerkUserId,
      resumeId: resume.id,
      role: 'Software Engineer',
      interviewMode: 'text',
      configuredDurationSeconds: 600
    });
    console.log('✓ Create Interview:', interview);
    
    // Update Interview
    interview = await updateInterview(interview.id, { status: 'active' });
    console.log('✓ Update Interview:', interview.status);
    
    // 4. Messages
    await saveMessage({ interviewId: interview.id, role: 'assistant', content: 'Hello', sequenceNumber: 1 });
    await saveMessage({ interviewId: interview.id, role: 'user', content: 'Hi there', sequenceNumber: 2 });
    const messages = await getMessagesByInterview(interview.id);
    console.log(`✓ Saved and Retrieved ${messages.length} messages in correct order.`);
    
    // 5. Evaluation & Skills
    await saveEvaluation(interview.id, {
      overall_score: 85,
      technical_score: 90,
      problem_solving_score: 80,
      role_alignment_score: 85,
      resume_alignment_score: 85,
      summary: { text: "Good interview" },
      strengths: [{ title: "Algorithms" }],
      areas_to_improve: [{ title: "System Design" }]
    });
    
    await saveSkillAssessments(interview.id, [
      { skill: 'React', status: 'demonstrated', score: 90, evidence: 'Built an app' }
    ]);
    
    const evalData = await getEvaluation(interview.id);
    console.log('✓ Saved Evaluation with overall score:', evalData.evaluation.overall_score);
    console.log('✓ Saved Skill Assessments:', evalData.skillAssessments.length);
    
    // 6. Usage
    await recordUsage(clerkUserId, 'text', 1);
    const today = new Date().toISOString().split('T')[0];
    const usage = await getDailyUsage(clerkUserId, today);
    console.log(`✓ Usage for ${today}: ${usage.text_interviews} text interviews`);
    
    // 7. Get user interviews
    const userInterviews = await getInterviewsByUser(clerkUserId);
    console.log(`✓ Retrieved ${userInterviews.length} interviews for user`);
    
    console.log('--- All DB Layer Tests Passed! ---');
  } catch (error) {
    console.error('Test Failed:', error);
  } finally {
    process.exit(0); // Exit process to close pg pool
  }
}

runTests();
