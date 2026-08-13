import { OpenAI } from 'openai';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

/**
 * Synthesize text to speech using OpenAI TTS.
 * 
 * @param {string} text - Text to speak
 * @returns {Buffer}    - MP3 audio buffer
 */
async function synthesize(text) {
  console.log(`\n[TTS] Synthesizing (${text.length} chars): "${text.substring(0, 80)}${text.length > 80 ? '...' : ''}"`);

  const response = await openai.audio.speech.create({
    model:           'gpt-4o-mini-tts',
    voice:           'alloy',
    input:           text,
    response_format: 'mp3',
  });

  // Convert the response body to a Node.js Buffer
  const arrayBuffer = await response.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  console.log(`[TTS] Generated ${buffer.length} bytes of audio.`);
  return buffer;
}

export { synthesize };
