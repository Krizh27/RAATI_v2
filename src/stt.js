import fs from 'fs';
import path from 'path';
import { OpenAI } from 'openai';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

/**
 * Transcribe an audio file using OpenAI Whisper.
 * 
 * @param {string} audioFilePath - Absolute path to the saved audio file
 * @returns {string} - Final transcript text
 */
async function transcribeAudio(audioFilePath) {
  console.log(`\n[STT] Transcribing: ${path.basename(audioFilePath)}`);

  const transcription = await openai.audio.transcriptions.create({
    file:            fs.createReadStream(audioFilePath),
    model:           'whisper-1',
    response_format: 'text',
  });

  // transcription is a plain string when response_format is 'text'
  const transcript = typeof transcription === 'string'
    ? transcription.trim()
    : transcription.text.trim();

  console.log(`[STT] Transcript: "${transcript}"`);
  return transcript;
}

export { transcribeAudio };
