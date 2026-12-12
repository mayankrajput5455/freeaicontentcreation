import type { GenerationOptions, FullScriptPackage, VideoFormat, SuiteResult } from './types';
import { asText, parseLooseJson } from './llm-json';
import { buildLanguageDirective, normalizeLanguage } from './language';
import {
  isLowQualityScript,
  normalizeScriptPackage,
  normalizeScriptThumbnail,
  normalizeSuiteResult,
} from './normalize';

/**
 * Ordered from fastest to most capable. Two of these are stable aliases, so the
 * site keeps working when Google retires a dated model (which is exactly what
 * happened to gemini-2.5-flash / gemini-2.5-pro).
 */
export const GEMINI_CANDIDATE_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-flash-lite-latest',
  'gemini-3.8-flash',
  'gemini-flash-latest',
];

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

export interface GeminiCallOptions {
  /** Stop starting new attempts after this epoch-ms timestamp. */
  deadline?: number;
  /** Aborted when the browser request is cancelled. */
  signal?: AbortSignal;
  /** Override the model order (used for provider failover). */
  models?: string[];
}

class ModelUnavailableError extends Error {}
class AuthError extends Error {}
class InvalidRequestError extends Error {}
class AbortedError extends Error {}

interface Schema {
  type: 'object' | 'array' | 'string' | 'integer' | 'number' | 'boolean';
  properties?: Record<string, Schema>;
  items?: Schema;
  required?: string[];
  description?: string;
  enum?: string[];
}

const SCENE_SCHEMA: Schema = {
  type: 'object',
  properties: {
    timecode: { type: 'string', description: 'e.g. 0:00 - 0:45' },
    sceneName: { type: 'string', description: 'e.g. Scene 1: The Cold-Open Hook' },
    visualDirection: { type: 'string', description: 'Specific camera framing, B-roll and graphics' },
    audioNarration: { type: 'string', description: 'Full verbatim spoken words for the teleprompter' },
    soundEffect: { type: 'string' },
  },
  required: ['timecode', 'sceneName', 'visualDirection', 'audioNarration', 'soundEffect'],
};

const TITLE_SCHEMA: Schema = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    charCount: { type: 'integer' },
    ctrScore: { type: 'integer' },
    hookType: { type: 'string' },
    reason: { type: 'string' },
  },
  required: ['title', 'charCount', 'ctrScore', 'hookType', 'reason'],
};

const DESCRIPTION_SCHEMA: Schema = {
  type: 'object',
  properties: {
    hookLines: { type: 'string' },
    chapters: {
      type: 'array',
      items: {
        type: 'object',
        properties: { time: { type: 'string' }, title: { type: 'string' } },
        required: ['time', 'title'],
      },
    },
    summary: { type: 'string' },
    bulletPoints: { type: 'array', items: { type: 'string' } },
    cta: { type: 'string' },
    hashtags: { type: 'array', items: { type: 'string' } },
  },
  required: ['hookLines', 'chapters', 'summary', 'bulletPoints', 'cta', 'hashtags'],
};

const COLOR_SCHEMA: Schema = {
  type: 'object',
  properties: { background: { type: 'string' }, text: { type: 'string' }, accent: { type: 'string' } },
  required: ['background', 'text', 'accent'],
};

const THUMBNAIL_SCHEMA: Schema = {
  type: 'object',
  properties: {
    boldText: { type: 'string' },
    subText: { type: 'string' },
    badgeText: { type: 'string' },
    visualPrompt: { type: 'string' },
    colorScheme: COLOR_SCHEMA,
    compositionTip: { type: 'string' },
  },
  required: ['boldText', 'subText', 'badgeText', 'visualPrompt', 'colorScheme', 'compositionTip'],
};

const SCRIPT_SCHEMA: Schema = {
  type: 'object',
  properties: {
    estimatedDuration: { type: 'string' },
    hookSummary: { type: 'string' },
    scriptScenes: { type: 'array', items: SCENE_SCHEMA },
    title: TITLE_SCHEMA,
    description: DESCRIPTION_SCHEMA,
    thumbnail: THUMBNAIL_SCHEMA,
  },
  required: ['estimatedDuration', 'hookSummary', 'scriptScenes', 'title', 'description', 'thumbnail'],
};

const SUITE_SCHEMA: Schema = {
  type: 'object',
  properties: {
    titles: { type: 'array', items: TITLE_SCHEMA },
    description: DESCRIPTION_SCHEMA,
    thumbnail: THUMBNAIL_SCHEMA,
  },
  required: ['titles', 'description', 'thumbnail'],
};

const THUMBNAIL_CONCEPT_SCHEMA: Schema = {
  type: 'object',
  properties: {
    headline: { type: 'string' },
    highlightWord: { type: 'string' },
    sublabel: { type: 'string' },
    badgeText: { type: 'string' },
    statPill: { type: 'string' },
    visualPrompt: { type: 'string' },
    themePreset: { type: 'string' },
    archetype: { type: 'string' },
    compositionTip: { type: 'string' },
  },
  required: [
    'headline',
    'highlightWord',
    'sublabel',
    'badgeText',
    'statPill',
    'visualPrompt',
    'themePreset',
    'archetype',
    'compositionTip',
  ],
};

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
  external?: AbortSignal
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort(new Error('Gemini request timed out'));
  }, Math.max(1000, timeoutMs));

  const onAbort = () => controller.abort(external?.reason);
  external?.addEventListener('abort', onAbort, { once: true });

  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (err) {
    if (external?.aborted) throw new AbortedError('The request was cancelled');
    if (controller.signal.aborted) throw new Error('Gemini request timed out');
    throw err;
  } finally {
    clearTimeout(timer);
    external?.removeEventListener('abort', onAbort);
  }
}

let discoveryCache: { apiKey: string; models: string[]; at: number } | null = null;

function modelScore(name: string): number {
  let score = 0;
  if (/flash/.test(name)) score -= 5;
  if (/lite/.test(name)) score -= 10;
  if (/preview/.test(name)) score += 3;
  if (/\bpro\b/.test(name)) score += 6;
  return score;
}

/**
 * Last-resort safety net: if every hard-coded model has been retired, ask the
 * API which models this key can actually use.
 */
async function discoverGeminiModels(apiKey: string, signal?: AbortSignal): Promise<string[]> {
  if (discoveryCache && discoveryCache.apiKey === apiKey && Date.now() - discoveryCache.at < 60 * 60 * 1000) {
    return discoveryCache.models;
  }

  try {
    const response = await fetchWithTimeout(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}&pageSize=200`,
      { method: 'GET' },
      10_000,
      signal
    );
    if (!response.ok) return [];

    const data: any = await response.json();
    const names: string[] = (data?.models || [])
      .map((model: any) => String(model?.name || '').replace(/^models\//, ''))
      .filter((name: string) => name && /gemini/i.test(name))
      .filter((name: string) => !/image|tts|embedding|live|audio|omni|robotics|learnlm|thinking/i.test(name))
      .filter((name: string) => /flash|pro/i.test(name));

    const models = [...new Set<string>(names)].sort((a, b) => modelScore(a) - modelScore(b)).slice(0, 4);
    discoveryCache = { apiKey, models, at: Date.now() };
    return models;
  } catch {
    return [];
  }
}

async function invokeGemini(
  apiKey: string,
  model: string,
  prompt: string,
  opts: { schema?: Schema; useSchema: boolean; temperature: number; maxOutputTokens: number },
  timeoutMs: number,
  signal?: AbortSignal
): Promise<any> {
  const generationConfig: Record<string, unknown> = {
    responseMimeType: 'application/json',
    temperature: opts.temperature,
    maxOutputTokens: opts.maxOutputTokens,
  };

  if (opts.useSchema && opts.schema) generationConfig.responseSchema = opts.schema;

  const response = await fetchWithTimeout(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig,
      }),
    },
    timeoutMs,
    signal
  );

  if (response.status === 404) {
    await response.body?.cancel().catch(() => {});
    throw new ModelUnavailableError(`Model ${model} is not available`);
  }

  if (response.status === 401) {
    const detail = await response.text().catch(() => '');
    throw new AuthError(`Gemini API key rejected (401) ${detail.slice(0, 200)}`);
  }

  if (response.status === 403) {
    const detail = await response.text().catch(() => '');
    if (/API key not valid|API_KEY_INVALID|API key expired/i.test(detail)) {
      throw new AuthError(`Gemini API key rejected (403)`);
    }
    // Usually "model not available for this key/region" — skip this model.
    throw new ModelUnavailableError(`Model ${model} is not available (${detail.slice(0, 120)})`);
  }

  if (response.status === 429 || response.status >= 500) {
    const detail = await response.text().catch(() => '');
    throw new Error(`Gemini API is temporarily unavailable (${response.status}) ${detail.slice(0, 120)}`);
  }

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    if (/API key not valid|API_KEY_INVALID|PERMISSION_DENIED/i.test(detail)) {
      throw new AuthError(`Gemini API key rejected (${response.status})`);
    }
    throw new InvalidRequestError(`Gemini API error ${response.status}: ${detail.slice(0, 300)}`);
  }

  const data: any = await response.json();
  const candidate = data?.candidates?.[0];
  const finishReason = candidate?.finishReason;
  const parts = Array.isArray(candidate?.content?.parts) ? candidate.content.parts : [];
  const text = parts
    .filter((part: any) => part && typeof part.text === 'string')
    .map((part: any) => part.text)
    .join('');

  if (!text.trim()) {
    const block = data?.promptFeedback?.blockReason;
    if (block) throw new InvalidRequestError(`Gemini blocked the request (${block})`);
    throw new Error(`Gemini returned an empty response (finishReason: ${finishReason || 'unknown'})`);
  }

  if (finishReason === 'MAX_TOKENS' && !/[}\]]\s*$/.test(text.trim())) {
    throw new Error('Gemini response was truncated before the JSON closed');
  }

  try {
    return parseLooseJson(text);
  } catch (err) {
    throw new Error(`Gemini returned malformed JSON: ${(err as Error).message}`);
  }
}

async function generateGeminiJson(
  apiKey: string,
  prompt: string,
  opts: {
    schema?: Schema;
    temperature?: number;
    maxOutputTokens?: number;
    deadline?: number;
    signal?: AbortSignal;
    models?: string[];
  } = {}
): Promise<any> {
  const cleanKey = apiKey.trim();
  if (!cleanKey) throw new Error('No Gemini API key available');

  const candidates = opts.models?.length ? opts.models : GEMINI_CANDIDATE_MODELS;
  const deadline = opts.deadline ?? Date.now() + 60_000;
  const temperature = opts.temperature ?? 0.8;
  const maxOutputTokens = opts.maxOutputTokens ?? 8192;

  let useSchema = Boolean(opts.schema);
  let sawUnavailable = false;
  let lastError: unknown = null;

  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  const runModels = async (models: string[]): Promise<any> => {
    for (const model of models) {
      if (Date.now() > deadline - 3000) break;

      let attempts = 0;
      while (attempts < 2) {
        if (Date.now() > deadline - 3000) break;

        const remaining = deadline - Date.now();
        const budget = /lite/.test(model) ? 25_000 : 45_000;
        const timeoutMs = Math.min(budget, Math.max(5000, remaining - 1000));

        try {
          return await invokeGemini(
            cleanKey,
            model,
            prompt,
            { schema: opts.schema, useSchema, temperature, maxOutputTokens },
            timeoutMs,
            opts.signal
          );
        } catch (err) {
          lastError = err;

          if (err instanceof AbortedError) throw err;
          if (err instanceof AuthError) throw err;

          if (err instanceof ModelUnavailableError) {
            sawUnavailable = true;
            break;
          }

          if (err instanceof InvalidRequestError) {
            if (useSchema) {
              // Some models reject structured output. Retry the same model
              // without the schema instead of burning the whole fallback chain.
              useSchema = false;
              continue;
            }
            break;
          }

          attempts += 1;
          if (attempts < 2 && Date.now() < deadline - 2000) {
            await sleep(700 * attempts);
          }
        }
      }
    }

    throw lastError || new Error('All Gemini models failed');
  };

  try {
    return await runModels(candidates);
  } catch (err) {
    if (err instanceof AuthError || err instanceof AbortedError) throw err;

    if (sawUnavailable) {
      const discovered = (await discoverGeminiModels(cleanKey, opts.signal)).filter(
        (model) => !candidates.includes(model)
      );
      if (discovered.length) return runModels(discovered);
    }

    throw err;
  }
}

export async function callGeminiScriptPackage(
  apiKey: string,
  format: VideoFormat,
  options: GenerationOptions,
  callOptions: GeminiCallOptions = {}
): Promise<FullScriptPackage> {
  const isShorts = format === 'shorts';
  const language = normalizeLanguage(options.language);

  const systemInstruction = `You are a versatile, top-tier YouTube Scriptwriter & Creative Producer.
Adapt your writing style, pacing, and scene structure naturally to fit the exact Video Topic, Creator Niche, Language, and Script Style requested — do NOT use cookie-cutter templates or generic filler phrases.
${buildLanguageDirective(language)}
- Write FULL, natural, teleprompter-ready spoken dialogue tailored to the real subject matter (include specific facts, steps, code/tools, ingredients, or stories relevant to the topic).
- Open with an authentic, topic-specific hook that fits the requested tone (no generic "Hey guys welcome back to my channel").
- Every scene must move the video forward; never repeat the same point in two scenes.
- Provide practical, varied visual/B-roll directions and sound design cues that match the scene's mood.
- Write a high-CTR YouTube title strictly under 60 characters, a natural SEO description with timestamps, and a matching thumbnail concept.
- Every field must be filled with real content. Never return empty strings, placeholders or "N/A".`;

  const sceneGuidance = isShorts
    ? 'Create 4-6 fast-paced scenes totaling 45-58 seconds, tightly focused on one core payoff. 20-40 spoken words per scene.'
    : 'Create 6-8 well-paced scenes totaling 8-12 minutes. Give each scene 110-170 words of rich, natural spoken dialogue tailored specifically to the topic.';

  const prompt = `Generate a full, production-ready, scene-by-scene YouTube Script Package for:
- Video Topic: "${options.topic}"
- Language: ${language}
- Format: ${isShorts ? 'YouTube Shorts / TikTok / Reels (9:16 vertical, under 60 seconds)' : 'Long-Form Video (16:9 horizontal, 8-12 minutes)'}
- Creator Niche: "${options.niche || 'General'}"
- Pacing & Hook Style: "${options.tone || 'Viral & High-CTR'}"
- Scene Depth Requirement: ${sceneGuidance}

Fill this structure with real, specific content (not descriptions of what to write):
{
  "estimatedDuration": "runtime such as 0:54 or 9:20 min",
  "hookSummary": "the psychological hook mechanism you used",
  "scriptScenes": [
    {
      "timecode": "0:00 - 0:15",
      "sceneName": "Scene 1: The Pattern Interrupt Hook",
      "visualDirection": "specific camera motion, framing, graphic pop-ups and lighting cues",
      "audioNarration": "full verbatim spoken words ready for a teleprompter",
      "soundEffect": "specific SFX cue"
    }
  ],
  "title": { "title": "...", "charCount": 0, "ctrScore": 0, "hookType": "...", "reason": "..." },
  "description": {
    "hookLines": "...",
    "chapters": [{ "time": "00:00", "title": "..." }],
    "summary": "...",
    "bulletPoints": ["...", "...", "..."],
    "cta": "...",
    "hashtags": ["#tag1", "#tag2", "#tag3"]
  },
  "thumbnail": {
    "boldText": "2-4 punchy uppercase words",
    "subText": "supporting line",
    "badgeText": "sticker badge",
    "visualPrompt": "ultra-detailed 16:9 FLUX prompt with dramatic studio lighting and clean negative space on the left",
    "colorScheme": { "background": "#121212", "text": "#FFDF00", "accent": "#0070F3" },
    "compositionTip": "..."
  }
}`;

  const parsed = await generateGeminiJson(apiKey, `${systemInstruction}\n\n${prompt}`, {
    schema: SCRIPT_SCHEMA,
    deadline: callOptions.deadline,
    signal: callOptions.signal,
    models: callOptions.models,
  });

  const pkg = normalizeScriptPackage(parsed, format, options);

  if (!isShorts && isLowQualityScript(pkg, 150)) {
    throw new Error(
      `Gemini returned a script that was too short for long-form video (${pkg.wordCount} words)`
    );
  }

  return pkg;
}

export async function callGeminiMetadata(
  apiKey: string,
  options: GenerationOptions,
  callOptions: GeminiCallOptions = {}
): Promise<SuiteResult> {
  const prompt = `You are a legendary YouTube Growth Consultant & Algorithm Strategist.
Generate 5 distinct viral title variations, a comprehensive SEO description, and a viral thumbnail concept for:
- Video Topic: "${options.topic}"
- Niche: "${options.niche || 'General'}"
- Tone: "${options.tone || 'Viral & High-CTR'}"
- Extra Keywords: "${options.keywords || 'None'}"
- Language: ${normalizeLanguage(options.language)}

${buildLanguageDirective(options.language)}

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

Return JSON with this structure, filled with real content (never empty strings):
{
  "titles": [{ "title": "...", "charCount": 0, "ctrScore": 0, "hookType": "...", "reason": "..." }],
  "description": { "hookLines": "...", "chapters": [{ "time": "00:00", "title": "..." }], "summary": "...", "bulletPoints": ["..."], "cta": "...", "hashtags": ["#tag1"] },
  "thumbnail": { "boldText": "2-4 uppercase words", "subText": "...", "badgeText": "...", "visualPrompt": "detailed 16:9 FLUX prompt", "colorScheme": { "background": "#121212", "text": "#FFDF00", "accent": "#0070F3" }, "compositionTip": "..." }
}`;

  const parsed = await generateGeminiJson(apiKey, prompt, {
    schema: SUITE_SCHEMA,
    deadline: callOptions.deadline,
    signal: callOptions.signal,
    models: callOptions.models,
  });

  return normalizeSuiteResult(parsed, options);
}

export async function callGeminiThumbnail(
  apiKey: string,
  input: ThumbnailPromptInput,
  callOptions: GeminiCallOptions = {}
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

Return JSON with every field filled:
{
  "headline": "...",
  "highlightWord": "...",
  "sublabel": "...",
  "badgeText": "...",
  "statPill": "...",
  "visualPrompt": "...",
  "themePreset": "one of dark-yellow, neon-cyan, crimson, purple, emerald-gold",
  "archetype": "${archetype}",
  "compositionTip": "..."
}`;

  const parsed = await generateGeminiJson(apiKey, prompt, {
    schema: THUMBNAIL_CONCEPT_SCHEMA,
    temperature: 0.9,
    deadline: callOptions.deadline,
    signal: callOptions.signal,
    models: callOptions.models,
  });

  const base = normalizeScriptThumbnail(
    {
      boldText: parsed?.headline ?? parsed?.boldText,
      subText: parsed?.sublabel ?? parsed?.subText,
      badgeText: parsed?.badgeText,
      visualPrompt: parsed?.visualPrompt,
      compositionTip: parsed?.compositionTip,
      colorScheme: parsed?.colorScheme,
    },
    { topic: input.topic, niche: input.niche, language: 'English' },
    'long'
  );

  return {
    headline: (asText(parsed?.headline) || base.boldText).toUpperCase(),
    highlightWord:
      asText(parsed?.highlightWord) || base.boldText.split(/\s+/).filter(Boolean).sort((a, b) => b.length - a.length)[0] || '',
    sublabel: asText(parsed?.sublabel) || base.subText || '',
    badgeText: asText(parsed?.badgeText) || base.badgeText,
    statPill: asText(parsed?.statPill) || '',
    visualPrompt: base.visualPrompt,
    themePreset: asText(parsed?.themePreset) || 'dark-yellow',
    archetype: asText(parsed?.archetype) || archetype,
    compositionTip: base.compositionTip,
  };
}
