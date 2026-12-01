import type {
  GenerationOptions,
  FullScriptPackage,
  VideoFormat,
  ScriptScene,
  SuiteResult,
} from './types';

export const GEMINI_CANDIDATE_MODELS = ['gemini-2.5-flash', 'gemini-flash-latest', 'gemini-2.5-pro'];

export interface ThumbnailPromptInput {
  topic: string;
  niche: string;
  archetype?: string;
  sceneSubject?: string;
  emotion?: string;
  style?: string;
  hasSubject?: boolean;
  hookElements?: string[];
}

export interface ThumbnailConceptResult {
  headline: string;
  highlightWord: string;
  sublabel: string;
  badgeText: string;
  statPill: string;
  visualPrompt: string;
  themePreset: string;
  archetype: string;
  compositionTip: string;
}

async function fetchGeminiJSON(apiKey: string, promptText: string): Promise<any> {
  const cleanKey = apiKey.trim();
  let lastError: any = null;

  for (const model of GEMINI_CANDIDATE_MODELS) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${cleanKey}`;
        const generationConfig: Record<string, any> = {
          responseMimeType: 'application/json',
          temperature: 0.78,
        };
        if (model.includes('flash')) {
          generationConfig.thinkingConfig = { thinkingBudget: 0 };
        }

        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: promptText }] }],
            generationConfig,
          }),
        });

        if (response.status === 503 || response.status === 429) {
          console.warn(`Gemini [${model}] returned ${response.status}, retrying...`);
          await new Promise((resolve) => setTimeout(resolve, 1000));
          continue;
        }

        if (!response.ok) {
          const errText = await response.text();
          throw new Error(`Gemini API Error [${model}] (${response.status}): ${errText}`);
        }

        const data = await response.json();
        const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!rawText) throw new Error(`Empty response from Gemini API [${model}]`);

        const cleanJson = rawText.replace(/```json/gi, '').replace(/```/g, '').trim();
        return JSON.parse(cleanJson);
      } catch (err: any) {
        lastError = err;
        if (attempt === 0) {
          await new Promise((resolve) => setTimeout(resolve, 800));
        }
      }
    }
  }

  throw lastError || new Error('All Gemini candidate models failed');
}

export async function callGeminiScriptPackage(
  apiKey: string,
  format: VideoFormat,
  options: GenerationOptions
): Promise<FullScriptPackage> {
  const isShorts = format === 'shorts';
  const language = options.language || 'English';

  const languageDirective =
    language === 'Hinglish'
      ? `LANGUAGE REQUIREMENT (HINGLISH): Write ALL spoken "audioNarration", "hookSummary", "title.title", "description" (hookLines, chapters, summary, bulletPoints, cta), and "thumbnail" text in natural, conversational Indian YouTuber HINGLISH (everyday spoken Hindi + English mixed smoothly using ONLY Roman/Latin letters, e.g., "Dosto aaj ke video mein hum dekhenge kaise aap free mein..."). Do NOT use Devanagari script. Keep "visualDirection" and "soundEffect" in clear English for the video editor.`
      : language === 'Hindi'
        ? `LANGUAGE REQUIREMENT (HINDI): Write ALL spoken "audioNarration", "hookSummary", "title.title", "description" (hookLines, chapters, summary, bulletPoints, cta), and "thumbnail" text in natural, engaging spoken HINDI written in Devanagari script (हिंदी — e.g., "दोस्तों आज के इस वीडियो में हम जानेंगे..."). Keep "visualDirection" and "soundEffect" in clear English for the video editor.`
        : `LANGUAGE REQUIREMENT (ENGLISH): Write everything in natural, conversational, high-retention English.`;

  const systemInstruction = `You are a versatile, top-tier YouTube Scriptwriter & Creative Producer.
Adapt your writing style, pacing, and scene structure naturally to fit the exact Video Topic, Creator Niche, Language, and Script Style requested—do NOT use cookie-cutter templates or generic filler phrases.
${languageDirective}
- Write FULL, natural, teleprompter-ready spoken dialogue tailored to the real subject matter (include specific facts, steps, code/tools, ingredients, or stories relevant to the topic).
- Open with an authentic, topic-specific hook that fits the requested tone (no generic "Hey guys welcome back to my channel").
- Provide practical, varied visual/B-roll directions and sound design cues that match the scene's mood.
- Write a high-CTR YouTube title strictly under 60 characters, a natural SEO description with timestamps, and a matching thumbnail concept.`;

  const sceneGuidance = isShorts
    ? 'Create 4-5 fast-paced scenes totaling 45-58 seconds, tightly focused on the core payoff.'
    : 'Create 5-7 well-paced scenes totaling 8-12 minutes. Give each scene rich, natural spoken dialogue (70-120 words per scene) tailored specifically to the topic.';

  const prompt = `Generate a full, production-ready, scene-by-scene YouTube Script Package for:
- Video Topic: "${options.topic}"
- Language: ${language}
- Format: ${isShorts ? 'YouTube Shorts / TikTok / Reels (9:16 vertical, under 60 seconds)' : 'Long-Form Video (16:9 horizontal, 8-12 minutes)'}
- Creator Niche: "${options.niche || 'General'}"
- Pacing & Hook Style: "${options.tone || 'Viral & High-CTR'}"
- Scene Depth Requirement: ${sceneGuidance}

Respond STRICTLY with a valid JSON object matching this schema:
{
  "estimatedDuration": "string (e.g. 0:54 or 10:20 min)",
  "hookSummary": "string (Brief analysis of the psychological hook mechanism)",
  "scriptScenes": [
    {
      "timecode": "string (e.g. 0:00 - 0:15)",
      "sceneName": "string (e.g. Scene 1: The Pattern Interrupt Hook)",
      "visualDirection": "string (Specific camera motion, framing, graphic pop-ups, lighting cues)",
      "audioNarration": "string (Full verbatim spoken words ready for a teleprompter. High retention, engaging, concrete, zero filler)",
      "soundEffect": "string (e.g. Sub-bass boom + crisp UI whoosh)"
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
    "visualPrompt": "string (Ultra-detailed 16:9 FLUX prompt with dramatic studio lighting and negative space on left)",
    "colorScheme": { "background": "#121212", "text": "#FFDF00", "accent": "#0070F3" },
    "compositionTip": "string"
  }
}
Do NOT include markdown backticks like \`\`\`json. Return only the raw JSON object.`;

  const parsed = await fetchGeminiJSON(apiKey, `${systemInstruction}\n\n${prompt}`);

  const fullNarration = (parsed.scriptScenes || [])
    .map((s: ScriptScene) => s.audioNarration)
    .join('\n\n');
  const wordCount = fullNarration.split(/\s+/).filter(Boolean).length;

  const chaptersFormatted = (parsed.description?.chapters || [])
    .map((c: { time: string; title: string }) => `${c.time} - ${c.title}`)
    .join('\n');

  const rawDescription = `${parsed.description?.hookLines || ''}

${chaptersFormatted ? `━━━━━━━━━━━━━━━━━━━━━━━━━━\n⏱️ TIMESTAMPS:\n${chaptersFormatted}\n` : ''}
━━━━━━━━━━━━━━━━━━━━━━━━━━
📌 WHAT YOU WILL LEARN:
${(parsed.description?.bulletPoints || []).map((b: string) => `• ${b}`).join('\n')}

━━━━━━━━━━━━━━━━━━━━━━━━━━
🚀 SUMMARY:
${parsed.description?.summary || ''}

━━━━━━━━━━━━━━━━━━━━━━━━━━
🔗 RESOURCES:
• Free Creator Suite: https://freeaicontentcreation.com

${parsed.description?.cta || ''}
${(parsed.description?.hashtags || []).join(' ')}`;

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
      charCount: parsed.title?.title?.length || 50,
      ctrScore: parsed.title?.ctrScore || 92,
    },
    description: {
      hookLines: parsed.description?.hookLines || '',
      chapters: parsed.description?.chapters || [],
      summary: parsed.description?.summary || '',
      bulletPoints: parsed.description?.bulletPoints || [],
      cta: parsed.description?.cta || '',
      hashtags: parsed.description?.hashtags || [],
      rawText: rawDescription,
    },
    thumbnail: {
      boldText: parsed.thumbnail?.boldText || "DON'T MISS THIS",
      subText: parsed.thumbnail?.subText || 'The 2026 Strategy',
      badgeText: parsed.thumbnail?.badgeText || 'MUST WATCH',
      visualPrompt: parsed.thumbnail?.visualPrompt || `Cinematic YouTube thumbnail for ${options.topic}`,
      colorScheme: parsed.thumbnail?.colorScheme || {
        background: '#121212',
        text: '#FFDF00',
        accent: '#0070F3',
      },
      compositionTip: parsed.thumbnail?.compositionTip || 'Keep subject on the right, bold text on the left.',
    },
  };
}

export async function callGeminiMetadata(
  apiKey: string,
  options: GenerationOptions
): Promise<SuiteResult> {
  const prompt = `You are a legendary YouTube Growth Consultant & Algorithm Strategist.
Generate 5 distinct viral title variations, a comprehensive SEO description, and a viral thumbnail concept for:
- Video Topic: "${options.topic}"
- Niche: "${options.niche || 'General'}"
- Tone: "${options.tone || 'Viral & High-CTR'}"
- Extra Keywords: "${options.keywords || 'None'}"

Rules for the 5 Titles (each MUST use a different psychological angle):
1. Curiosity Gap (withholds the core secret so viewers must click)
2. Contrarian / Pattern Interrupt (challenges a common belief)
3. Specific Outcome / Numbers (concrete metric or timeframe)
4. Speed / Shortcut ("How I Did X in Y")
5. Authority / Case Study ("I Tested X So You Don't Have To")
- EVERY title MUST be under 60 characters so it never truncates on mobile YouTube feeds.
- Front-load primary keywords and emotional triggers.
- Provide realistic CTR scores (86-99) and a specific explanation of why it works.

Rules for Description:
1. First 2 lines above "Show More" must be sticky and keyword-dense for Google & YouTube Search indexing.
2. Include 5-7 realistic 00:00 timestamp chapters.
3. 4-5 concrete, specific bullet points summarizing actionable takeaways.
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
    "visualPrompt": "string (Ultra-detailed 16:9 FLUX prompt with dramatic lighting and negative space on left)",
    "colorScheme": { "background": "#121212", "text": "#FFDF00", "accent": "#0070F3" },
    "compositionTip": "string",
    "aspectRatio": "16:9"
  }
}
Do NOT include markdown backticks like \`\`\`json. Return only the raw JSON object.`;

  const parsed = await fetchGeminiJSON(apiKey, prompt);

  const chaptersFormatted = (parsed.description?.chapters || [])
    .map((c: { time: string; title: string }) => `${c.time} - ${c.title}`)
    .join('\n');

  const rawDescription = `${parsed.description?.hookLines || ''}

${chaptersFormatted ? `━━━━━━━━━━━━━━━━━━━━━━━━━━\n⏱️ TIMESTAMPS:\n${chaptersFormatted}\n` : ''}
━━━━━━━━━━━━━━━━━━━━━━━━━━
📌 WHAT YOU WILL LEARN:
${(parsed.description?.bulletPoints || []).map((b: string) => `• ${b}`).join('\n')}

━━━━━━━━━━━━━━━━━━━━━━━━━━
🚀 SUMMARY:
${parsed.description?.summary || ''}

━━━━━━━━━━━━━━━━━━━━━━━━━━
🔗 RESOURCES:
• Free Creator Suite: https://freeaicontentcreation.com

${parsed.description?.cta || ''}
${(parsed.description?.hashtags || []).join(' ')}`;

  const finalTitles = (parsed.titles || []).map((t: any) => ({
    ...t,
    charCount: t.title?.length || 45,
    ctrScore: t.ctrScore || 90,
  }));

  const seed = Math.floor(Math.random() * 900000) + 100000;
  const cleanPrompt = encodeURIComponent(
    (parsed.thumbnail?.visualPrompt || `Cinematic background for ${options.topic}`).trim()
  );
  const aiImageUrl = `https://image.pollinations.ai/prompt/${cleanPrompt}?width=1280&height=720&model=flux&nologo=true&seed=${seed}`;

  return {
    titles: finalTitles,
    description: {
      hookLines: parsed.description?.hookLines || '',
      chapters: parsed.description?.chapters || [],
      summary: parsed.description?.summary || '',
      bulletPoints: parsed.description?.bulletPoints || [],
      cta: parsed.description?.cta || '',
      hashtags: parsed.description?.hashtags || [],
      rawText: rawDescription,
    },
    thumbnail: {
      headline: parsed.thumbnail?.boldText || "DON'T MISS THIS",
      sublabel: parsed.thumbnail?.subText || 'The 2026 Strategy',
      badgeText: parsed.thumbnail?.badgeText || 'MUST WATCH',
      visualPrompt: parsed.thumbnail?.visualPrompt || `Cinematic YouTube thumbnail for ${options.topic}`,
      themePreset: 'dark-yellow',
      compositionTip: parsed.thumbnail?.compositionTip || 'Keep subject on the right, bold text on the left.',
      aspectRatio: '16:9',
      aiImageUrl,
    },
  };
}

export async function callGeminiThumbnail(
  apiKey: string,
  input: ThumbnailPromptInput
): Promise<ThumbnailConceptResult> {
  const archetype = input.archetype || 'mrbeast';
  const sceneSubject = input.sceneSubject?.trim() || '';
  const emotion = input.emotion || 'shocked';
  const hookElements = input.hookElements || ['arrow', 'rim-glow'];

  const archetypeGuide: Record<string, string> = {
    mrbeast:
      'MrBeast / High-Energy Viral style: ultra-saturated high-contrast colors, dramatic rim lighting, explosive energy, vibrant focal props on the right, clean dark/blurred negative space on the left for massive 3D text.',
    mkbhd:
      'MKBHD / Clean Tech Hero style: ultra-sharp studio product/tech photography, moody matte dark background, crisp teal-and-orange or purple-and-cyan dual rim lighting, shallow depth of field bokeh, minimalist composition.',
    hormozi:
      'Alex Hormozi / Authority Talking Head style: dark moody studio backdrop, dramatic chiaroscuro rim light, subtle blurred financial chart or studio gear in background, high-contrast editorial look.',
    veritasium:
      'Veritasium / Curiosity Mystery style: cinematic spotlight illuminating an intriguing scientific or real-world focal object on the right, atmospheric volumetric fog, deep shadows on the left.',
    'before-after':
      'Split-Screen Before vs After style: 50/50 vertical split composition — left half moody/dull/chaotic desaturated red-gray tone, right half vibrant/glowing/successful neon cyan-gold tone, dramatic visual contrast.',
  };

  const prompt = `You are a world-class YouTube Creative Director & Thumbnail Strategist who designs 15%+ CTR thumbnails for top creators.
Design a viral 1280x720 thumbnail concept based on the creator's exact brief:
- Video Topic: "${input.topic}"
- Creator Niche: "${input.niche}"
- Viral YouTube Archetype: "${archetypeGuide[archetype] || archetypeGuide.mrbeast}"
- Requested Scene / Focal Subject / Props: "${sceneSubject || 'Auto-choose the single most clickable visual metaphor for this topic'}"
- Creator Emotion / Expression: "${emotion}"
- User Uploaded Own Photo Cutout: ${input.hasSubject ? 'YES (Leave clean glowing space on the right side for their portrait cutout! Do NOT draw a random person face in the background if they uploaded their own photo.)' : 'NO (Include an expressive subject or iconic hero focal object on the right side in the FLUX image.)'}
- Requested Visual Hook Elements: ${hookElements.join(', ') || 'none'}
- Lighting / Art Style: "${input.style || 'Cinematic Studio Lighting'}"

CRITICAL RULES FOR HIGH-CTR YOUTUBE THUMBNAILS:
1. "visualPrompt" MUST describe a clean, text-free 16:9 image (NO words, NO letters, NO watermarks in the generated image — our studio renders crisp 3D vector typography separately!).
2. Keep the LEFT 42% darker/cleaner for readable bold text (unless archetype is "before-after", where both halves have clear focal contrast).
3. "headline" must be 2-4 punchy, curiosity-triggering uppercase words (e.g., "IT'S BROKEN", "I QUIT", "10X FASTER", "DON'T DO THIS").
4. "highlightWord" must be the single strongest word from "headline" (or a short power word) to highlight in bright accent color.
5. "statPill" should be a short, believable proof/metric badge if relevant (e.g., "+$14,200/MO", "98% FASTER", "0 TO 100K", "DAY 1 vs 30").

Respond STRICTLY with a valid JSON object matching this schema:
{
  "headline": "string (2-4 all-caps words)",
  "highlightWord": "string (1 word from headline to color-highlight)",
  "sublabel": "string (2-4 words supporting line)",
  "badgeText": "string (1-2 words sticker, e.g. 2026 TEST, LIVE PROOF)",
  "statPill": "string (short metric pill, e.g. +312% CTR or $0 TO $10K)",
  "visualPrompt": "string (Ultra-detailed 16:9 FLUX image prompt, zero text/letters in image, photorealistic, 8k, dramatic studio lighting)",
  "themePreset": "string (one of: 'dark-yellow', 'neon-cyan', 'crimson', 'purple', 'emerald-gold')",
  "archetype": "${archetype}",
  "compositionTip": "string (1-2 sentence tip explaining why this layout wins clicks)"
}
Do NOT include markdown backticks like \`\`\`json. Return only the raw JSON object.`;

  return await fetchGeminiJSON(apiKey, prompt);
}
