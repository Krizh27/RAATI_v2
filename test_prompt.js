require('dotenv').config();
const { chat, resetInterview } = require('./src/interview.js');

async function runTests() {
  resetInterview();
  
  // Provide some dummy RAG chunks so the LLM has context
  const mockChunks = [
    { text: "Candidate has 5 years of experience in Node.js and MongoDB. Worked at TechCorp on a payment microservice.", score: 0.9 },
    { text: "Candidate knows React and built an e-commerce dashboard. Implemented JWT authentication.", score: 0.8 }
  ];

  console.log("=== TEST 1: First Question (English, Short, Resume-grounded) ===");
  // Using Hindi text to test language rule
  let res = await chat("मेरा नाम राहुल है और मैं इंटरव्यू के लिए तैयार हूँ। (My name is Rahul and I am ready for the interview.)", mockChunks);
  console.log("Response:", res, "\nWords:", res.split(/\s+/).length, "\n");

  console.log("=== TEST 2: Answer to Q1 (Follow-up question, Short) ===");
  res = await chat("I used Node.js for the backend and MongoDB for the database.", mockChunks);
  console.log("Response:", res, "\nWords:", res.split(/\s+/).length, "\n");

  console.log("=== TEST 3: Off-topic candidate request ===");
  res = await chat("By the way, what is the weather like today?", mockChunks);
  console.log("Response:", res, "\nWords:", res.split(/\s+/).length, "\n");

  console.log("=== TEST 4: Answer to Q3 ===");
  res = await chat("Yes, I used JWT for authentication.", mockChunks);
  console.log("Response:", res, "\nWords:", res.split(/\s+/).length, "\n");

  console.log("=== TEST 5: Answer to Q4 ===");
  res = await chat("It was a microservice architecture. I handled transactions using MongoDB sessions.", mockChunks);
  console.log("Response:", res, "\nWords:", res.split(/\s+/).length, "\n");

  console.log("=== TEST 6/7: Answer to Q5 / Attempt to ask Q6 (Should complete) ===");
  res = await chat("I optimized the query using indexing.", mockChunks);
  console.log("Response:", res, "\nWords:", res.split(/\s+/).length, "\n");
}

runTests().catch(console.error);
