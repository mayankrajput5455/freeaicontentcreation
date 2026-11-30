import fs from 'fs';

// Read .env manually
const env = fs.readFileSync('.env', 'utf-8');
env.split('\n').forEach(line => {
  const [k, ...v] = line.split('=');
  if (k && v.length) process.env[k.trim()] = v.join('=').trim();
});

import { generateScriptWithAI } from './src/lib/ai-engine.js';

async function main() {
  console.log('Testing generateScriptWithAI with GEMINI_API_KEY...');
  const res = await generateScriptWithAI('long', {
    topic: 'How to Build an AI Agent in 2026',
    niche: 'Tech & Artificial Intelligence',
    tone: 'Viral & High-CTR'
  });
  console.log('Provider used:', res.provider);
  console.log('Title:', res.package.title);
  console.log('Duration:', res.package.estimatedDuration);
  console.log('Hook Summary:', res.package.hookSummary);
  console.log('First Scene:');
  console.log('Timecode:', res.package.scriptScenes[0]?.timecode);
  console.log('Visual:', res.package.scriptScenes[0]?.visualDirection);
  console.log('Audio:', res.package.scriptScenes[0]?.audioNarration);
}

main().catch(console.error);
