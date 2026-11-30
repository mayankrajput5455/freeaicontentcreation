import type {
  GenerationOptions,
  FullScriptPackage,
  VideoFormat,
  ScriptScene,
  SuiteResult,
  ThumbnailConcept,
} from './types';

export const GEMINI_DEFAULT_MODEL = 'gemini-2.5-flash';

/**
 * Call Gemini API for complete production script package (Long-Form 16:9 or Shorts 9:16)
 */
export async function callGeminiScriptPackage(
  apiKey: string,
  format: VideoFormat,
  options: GenerationOptions
): Promise<FullScriptPackage> {
  const isShorts = format === 'shorts';

  const systemInstruction = `You are an elite YouTube Creator, Retention Director, and Master Scriptwriter.
Your scripts are famous for holding 70%+ retention, featuring:
- Immediate 3-second psychological hooks (NO generic welcomes, NO "In this video", NO fluff)
- Direct, punchy, conversational spoken narration tailored for high-energy creators (like MrBeast, Fireship, Veritasium)
- Concrete specifics: real frameworks, practical demonstrations, exact numbers, and psychological open loops
- Distinct visual B-roll camera instructions (specific lighting, focal lengths, kinetic on-screen text overlays, snap zooms)
- Foley and SFX cues that accentuate emotional shifts
- Algorithmic YouTube titles strictly under 60 characters for mobile displays
- Rich SEO description with 00:00 timestamp chapters and high-intent keyword hooks
- Thumbnail design concept with bold 2-4 word headline and Midjourney/FLUX prompt`;

  const prompt = `Generate a full, production-ready, scene-by-scene YouTube Script Package for:
- Video Topic: "${options.topic}"
- Format: ${isShorts ? 'YouTube Shorts / TikTok / Reels (9:16 vertical, under 60 seconds)' : 'Long-Form Video (16:9 horizontal, 8-12 minutes)'}
- Creator Niche: "${options.niche || 'General'}"
- Pacing & Hook Style: "${options.tone || 'Viral & High-CTR'}"

Respond STRICTLY with a valid JSON object matching this schema:
{
  "estimatedDuration": "string (e.g. 0:54 or 9:45 min)",
  "hookSummary": "string (Brief analysis of the psychological hook mechanism)",
  "scriptScenes": [
    {
      "timecode": "string (e.g. 0:00 - 0:15)",
      "sceneName": "string (e.g. Scene 1: The Broken Promise Hook)",
      "visualDirection": "string (Specific camera motion, framing, graphic pop-ups, lighting cues)",
      "audioNarration": "string (Exact verbatim spoken words. High retention, engaging, zero filler)",
      "soundEffect": "string (e.g. Sub-bass boom + vinyl stop)"
    }
  ],
  "title": {
    "title": "string (MUST BE UNDER 60 CHARACTERS for mobile screens)",
    "charCount": number,
    "ctrScore": number (88-99),
    "hookType": "string (e.g. Curiosity Gap, Pattern Interrupt)",
    "reason": "string (Why this title triggers clicks)"
  },
  "description": {
    "hookLines": "string (First 2 lines above 'Show More', packed with primary keyword)",
    "chapters": [{ "time": "00:00", "title": "string" }],
    "summary": "string (Detailed SEO summary)",
    "bulletPoints": ["string", "string", "string", "string"],
    "cta": "string (Call to action)",
    "hashtags": ["#tag1", "#tag2", "#tag3", "#tag4", "#tag5"]
  },
  "thumbnail": {
    "boldText": "string (2-4 punchy, high-contrast all-caps words, e.g. DON'T DO THIS!)",
    "subText": "string (Supporting line)",
    "badgeText": "string (Sticker badge, e.g. MUST WATCH)",
    "visualPrompt": "string (Ultra-detailed 16:9 Midjourney/FLUX prompt with dramatic studio lighting and negative space on left)",
    "colorScheme": { "background": "#121212", "text": "#FFDF00", "accent": "#0070F3" },
    "compositionTip": "string"
  }
}
Do NOT include markdown backticks like \`\`\`json. Return only the raw JSON object.`;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_DEFAULT_MODEL}:generateContent?key=${apiKey.trim()}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: `${systemInstruction}\n\n${prompt}` }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.75,
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini API Error (${response.status}): ${errText}`);
  }

  const data = await response.json();
  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) throw new Error('Empty response from Gemini API');

  const cleanJson = rawText.replace(/```json/gi, '').replace(/```/g, '').trim();
  const parsed = JSON.parse(cleanJson);

  const fullNarration = (parsed.scriptScenes || [])
    .map((s: ScriptScene) => s.audioNarration)
    .join('\n\n');
  const wordCount = fullNarration.split(/\s+/).filter(Boolean).length;

  const chaptersFormatted = (parsed.description.chapters || [])
    .map((c: { time: string; title: string }) => `${c.time} - ${c.title}`)
    .join('\n');

  const rawDescription = `${parsed.description.hookLines || ''}

${chaptersFormatted ? `━━━━━━━━━━━━━━━━━━━━━━━━━━\n⏱️ TIMESTAMPS:\n${chaptersFormatted}\n` : ''}
━━━━━━━━━━━━━━━━━━━━━━━━━━
📌 WHAT YOU WILL LEARN:
${(parsed.description.bulletPoints || []).map((b: string) => `• ${b}`).join('\n')}

━━━━━━━━━━━━━━━━━━━━━━━━━━
🚀 SUMMARY:
${parsed.description.summary || ''}

━━━━━━━━━━━━━━━━━━━━━━━━━━
🔗 RESOURCES:
• Free Creator Suite: https://freeaicontentcreation.com

${parsed.description.cta || ''}
${(parsed.description.hashtags || []).join(' ')}`;

  return {
    format,
    topic: options.topic,
    estimatedDuration: parsed.estimatedDuration || (isShorts ? '0:58' : '10:15 min'),
    wordCount,
    hookSummary: parsed.hookSummary || 'High-retention psychological structure',
    scriptScenes: parsed.scriptScenes || [],
    fullNarrationText: fullNarration,
    title: {
      ...parsed.title,
      charCount: parsed.title?.title?.length || 0,
    },
    description: {
      ...parsed.description,
      rawText: rawDescription,
    },
    thumbnail: {
      ...parsed.thumbnail,
      aspectRatio: isShorts ? '9:16' : '16:9',
    },
  };
}

/**
 * Call Gemini API for metadata suite (titles, description, thumbnail concept)
 */
export async function callGeminiMetadata(
  apiKey: string,
  options: GenerationOptions
): Promise<SuiteResult> {
  const prompt = `You are a legendary YouTube Growth Consultant & Algorithm Strategist.
Generate 5 viral title variations, a comprehensive SEO description, and a thumbnail design for:
- Video Topic: "${options.topic}"
- Niche: "${options.niche || 'General'}"
- Tone: "${options.tone || 'Viral & High-CTR'}"
- Extra Keywords: "${options.keywords || 'None'}"

Rules for Titles:
1. Every title MUST be under 60 characters so it never cuts off on mobile screens.
2. Front-load primary keywords and emotional triggers.
3. Provide realistic CTR scores (85-99).

Rules for Description:
1. First 2 lines above "Show More" must be sticky and keyword-dense for Google Search indexing.
2. Include schema-valid 00:00 timestamp chapters.
3. Bullet points summarizing actionable takeaways.
4. Curated hashtags.

Respond STRICTLY with a valid JSON object matching this schema:
{
  "titles": [
    {
      "title": "string (under 60 chars)",
      "charCount": number,
      "ctrScore": number,
      "hookType": "string",
      "reason": "string"
    }
  ],
  "description": {
    "hookLines": "string",
    "chapters": [{ "time": "00:00", "title": "string" }],
    "summary": "string",
    "bulletPoints": ["string", "string", "string", "string"],
    "cta": "string",
    "hashtags": ["#tag1", "#tag2", "#tag3", "#tag4", "#tag5"]
  },
  "thumbnail": {
    "boldText": "string (2-4 words in all caps)",
    "subText": "string",
    "badgeText": "string",
    "visualPrompt": "string (Ultra-detailed 16:9 Midjourney/FLUX prompt)",
    "colorScheme": { "background": "#121212", "text": "#FFDF00", "accent": "#0070F3" },
    "compositionTip": "string",
    "aspectRatio": "16:9"
  }
}
Do NOT include markdown backticks like \`\`\`json. Return only the raw JSON object.`;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_DEFAULT_MODEL}:generateContent?key=${apiKey.trim()}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.75,
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini API Error (${response.status}): ${errText}`);
  }

  const data = await response.json();
  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) throw new Error('Empty response from Gemini API');

  const cleanJson = rawText.replace(/```json/gi, '').replace(/```/g, '').trim();
  const parsed = JSON.parse(cleanJson);

  const chaptersFormatted = (parsed.description.chapters || [])
    .map((c: { time: string; title: string }) => `${c.time} - ${c.title}`)
    .join('\n');

  const rawDescription = `${parsed.description.hookLines || ''}

${chaptersFormatted ? `━━━━━━━━━━━━━━━━━━━━━━━━━━\n⏱️ TIMESTAMPS:\n${chaptersFormatted}\n` : ''}
━━━━━━━━━━━━━━━━━━━━━━━━━━
📌 WHAT YOU WILL LEARN:
${(parsed.description.bulletPoints || []).map((b: string) => `• ${b}`).join('\n')}

━━━━━━━━━━━━━━━━━━━━━━━━━━
🚀 SUMMARY:
${parsed.description.summary || ''}

━━━━━━━━━━━━━━━━━━━━━━━━━━
🔗 RESOURCES:
• Free Creator Suite: https://freeaicontentcreation.com

${parsed.description.cta || ''}
${(parsed.description.hashtags || []).join(' ')}`;

  return {
    topic: options.topic,
    titles: (parsed.titles || []).map((t: any) => ({
      ...t,
      charCount: t.title?.length || 0,
    })),
    description: {
      ...parsed.description,
      rawText: rawDescription,
    },
    thumbnail: {
      ...parsed.thumbnail,
      aspectRatio: '16:9',
    },
  };
}

/**
 * Call Gemini API for thumbnail visual concept & prompt
 */
export async function callGeminiThumbnail(
  apiKey: string,
  topic: string,
  niche: string,
  style: string,
  hasSubject: boolean
): Promise<{
  headline: string;
  sublabel: string;
  badgeText: string;
  visualPrompt: string;
  themePreset: string;
  compositionTip: string;
}> {
  const prompt = `You are a world-class YouTube Creative Director producing thumbnails with 15%+ CTR.
Create a high-impact 1280x720 thumbnail concept for:
- Video Topic: "${topic}"
- Niche: "${niche}"
- Art & Lighting Style: "${style}"
- Has Creator Photo / Cutout: ${hasSubject ? 'Yes' : 'No'}

Respond STRICTLY with a valid JSON object matching this schema:
{
  "headline": "string (2-4 punchy, high-impact all-caps words that create curiosity, e.g. DON'T DO THIS!, 10X FASTER, I WAS WRONG)",
  "sublabel": "string (2-4 words supporting line, e.g. The 2026 Blueprint)",
  "badgeText": "string (1-2 words sticker, e.g. MUST WATCH, NEW 2026, CRITICAL)",
  "visualPrompt": "string (Ultra-detailed 16:9 FLUX diffusion prompt describing dramatic cinematic lighting, rich colors, leaving clear negative space on the left side for bold text)",
  "themePreset": "string (one of: 'dark-yellow', 'neon-cyan', 'crimson', 'purple')",
  "compositionTip": "string"
}
Do NOT include markdown backticks like \`\`\`json. Return only the raw JSON object.`;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_DEFAULT_MODEL}:generateContent?key=${apiKey.trim()}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.75,
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini Thumbnail Error (${response.status}): ${errText}`);
  }

  const data = await response.json();
  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
  const cleanJson = rawText.replace(/```json/gi, '').replace(/```/g, '').trim();
  return JSON.parse(cleanJson);
}
