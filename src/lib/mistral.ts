import type {
  GenerationOptions,
  DescriptionResult,
  ThumbnailConcept,
  SuiteResult,
  VideoFormat,
  FullScriptPackage,
  TitleResult,
} from './types';
import { buildDescriptionText, normalizeTimestamp } from './description';
import { clampTitle, parseLooseJson } from './llm-json';
import { buildLanguageDirective, formatDurationLabel, languageKind, normalizeLanguage } from './language';
import {
  buildFallbackDescriptionFields,
  buildFallbackHookSummary,
  buildFallbackScenes,
  buildFallbackThumbnailPrompt,
  buildFallbackTitles,
  fallbackContext,
} from './fallback-content';
import {
  countWords,
  normalizeScriptPackage,
  normalizeSuiteResult,
} from './normalize';

export const MISTRAL_DEFAULT_MODEL = 'mistral-small-latest';

const MISTRAL_CANDIDATE_MODELS = ['mistral-small-latest', 'mistral-medium-latest', 'mistral-large-latest'];

export interface MistralCallOptions {
  signal?: AbortSignal;
}

/* -------------------------------------------------------------------------- */
/* Deterministic fallback (never throws, works for long + shorts)             */
/* -------------------------------------------------------------------------- */

function thumbCopy(options: GenerationOptions, isShorts: boolean): Pick<ThumbnailConcept, 'boldText' | 'subText' | 'badgeText' | 'compositionTip'> {
  const kind = languageKind(options.language);

  if (kind === 'hindi') {
    return {
      boldText: isShorts ? 'ये गलती मत करो!' : 'पूरा प्लान',
      subText: '2026 का तरीका',
      badgeText: 'ज़रूर देखें',
      compositionTip:
        'टेक्स्ट 4 शब्दों से कम रखें और इसे बाईं ओर रखें ताकि YouTube का duration badge इसे न ढके।',
    };
  }

  if (kind === 'hinglish') {
    return {
      boldText: isShorts ? 'YE GALTI MAT KARO!' : 'THE BLUEPRINT',
      subText: '2026 Ka Tarika',
      badgeText: 'ZAROOR DEKHO',
      compositionTip:
        'Text ko 4 words se chhota rakho aur left side par rakho taaki YouTube ka duration badge use na dhake.',
    };
  }

  return {
    boldText: isShorts ? 'STOP DOING THIS!' : 'THE BLUEPRINT',
    subText: 'The 2026 Strategy',
    badgeText: 'MUST WATCH',
    compositionTip:
      'Keep the text under 4 words on the left side so YouTube’s bottom-right duration badge never covers it.',
  };
}

function fallbackChapters(options: GenerationOptions) {
  const scenes = buildFallbackScenes(options, false);
  return scenes.map((scene, index) => ({
    time: normalizeTimestamp(scene.timecode) || '00:00',
    title:
      scene.sceneName.replace(/^(scene|सीन|भाग)\s*\d+\s*[:.\-]\s*/i, '').trim() || `Part ${index + 1}`,
  }));
}

export function generateMockResults(options: GenerationOptions): SuiteResult {
  const ctx = fallbackContext(options);
  const fields = buildFallbackDescriptionFields(options);
  const chapters = fallbackChapters(options);
  const thumb = thumbCopy(options, false);

  const description: DescriptionResult = {
    ...fields,
    chapters,
    hashtags: ['#YouTube', '#ContentCreator', '#CreatorTips', '#VideoStrategy', '#2026'],
    rawText: '',
  };
  description.rawText = buildDescriptionText(description);

  return {
    topic: ctx.topic,
    titles: buildFallbackTitles(options),
    description,
    thumbnail: {
      ...thumb,
      visualPrompt: buildFallbackThumbnailPrompt(options, false),
      colorScheme: { background: '#121212', text: '#FFDF00', accent: '#0070F3' },
      aspectRatio: '16:9',
    },
  };
}

export function generateMockScriptPackage(
  format: VideoFormat,
  options: GenerationOptions
): FullScriptPackage {
  const ctx = fallbackContext(options);
  const isShorts = format === 'shorts';
  const scenes = buildFallbackScenes(options, isShorts);
  const fullNarration = scenes.map((scene) => scene.audioNarration).join('\n\n');
  const wordCount = countWords(fullNarration);
  const fields = buildFallbackDescriptionFields(options);

  const chapters = isShorts
    ? []
    : scenes.map((scene, index) => ({
        time: normalizeTimestamp(scene.timecode) || '00:00',
        title:
          scene.sceneName.replace(/^(scene|सीन|भाग)\s*\d+\s*[:.\-]\s*/i, '').trim() || `Part ${index + 1}`,
      }));

  const description: DescriptionResult = {
    ...fields,
    chapters,
    hashtags: isShorts
      ? ['#Shorts', '#Viral', '#CreatorTips', '#HowTo', '#2026']
      : ['#YouTube', '#ContentCreator', '#CreatorTips', '#VideoStrategy', '#2026'],
    rawText: '',
  };
  description.rawText = buildDescriptionText(description);

  const titles = buildFallbackTitles(options);
  const titleSource = isShorts ? titles[2] : titles[0];
  const titleText = clampTitle(
    isShorts ? `${titleSource.title} #shorts` : titleSource.title,
    60
  );

  const title: TitleResult = {
    ...titleSource,
    title: titleText,
    charCount: titleText.length,
  };

  const thumb = thumbCopy(options, isShorts);

  return {
    format,
    topic: ctx.topic,
    estimatedDuration: formatDurationLabel(wordCount, format, ctx.language),
    wordCount,
    hookSummary: buildFallbackHookSummary(options, isShorts),
    scriptScenes: scenes,
    fullNarrationText: fullNarration,
    title,
    description,
    thumbnail: {
      ...thumb,
      visualPrompt: buildFallbackThumbnailPrompt(options, isShorts),
      colorScheme: isShorts
        ? { background: '#0a0a0a', text: '#FFDF00', accent: '#FF0080' }
        : { background: '#121212', text: '#FFDF00', accent: '#0070F3' },
      compositionTip: thumb.compositionTip,
      aspectRatio: isShorts ? '9:16' : '16:9',
    },
  };
}

/* -------------------------------------------------------------------------- */
/* Mistral API                                                                */
/* -------------------------------------------------------------------------- */

async function callMistral(
  apiKey: string,
  prompt: string,
  temperature: number,
  signal?: AbortSignal
): Promise<any> {
  const cleanKey = apiKey.trim();
  if (!cleanKey) throw new Error('No Mistral API key available');

  let lastError: unknown = null;

  for (const model of MISTRAL_CANDIDATE_MODELS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(new Error('Mistral request timed out')), 45_000);
    const onAbort = () => controller.abort(signal?.reason);
    signal?.addEventListener('abort', onAbort, { once: true });

    try {
      const response = await fetch('https://api.mistral.ai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cleanKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [{ role: 'user', content: prompt }],
          temperature,
          max_tokens: 4096,
          response_format: { type: 'json_object' },
        }),
        signal: controller.signal,
      });

      if (response.status === 401 || response.status === 402 || response.status === 403) {
        const detail = await response.text().catch(() => '');
        throw new Error(`Mistral API rejected the key (${response.status}): ${detail.slice(0, 200)}`);
      }

      if (response.status === 404 || response.status === 422) {
        lastError = new Error(`Mistral model ${model} is unavailable (${response.status})`);
        continue;
      }

      if (!response.ok) {
        const detail = await response.text().catch(() => '');
        throw new Error(`Mistral API error (${response.status}): ${detail.slice(0, 200)}`);
      }

      const data: any = await response.json();
      const content = data?.choices?.[0]?.message?.content;
      if (!content) throw new Error('Mistral returned an empty response');
      return parseLooseJson(content);
    } catch (err) {
      if (signal?.aborted) throw new Error('The request was cancelled');
      lastError = err;
      // Auth/billing errors will not be fixed by another model.
      if (/rejected the key|\(40[123]\)/.test((err as Error)?.message || '')) throw err;
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
    }
  }

  throw lastError || new Error('Mistral request failed');
}

export async function callMistralAIScriptPackage(
  apiKey: string,
  format: VideoFormat,
  options: GenerationOptions,
  callOptions: MistralCallOptions = {}
): Promise<FullScriptPackage> {
  const isShorts = format === 'shorts';
  const language = normalizeLanguage(options.language);

  const prompt = `You are a world-class YouTube Scriptwriter and Algorithm Retention Engineer.
Generate a complete, production-ready YouTube script package for:
- Format: ${isShorts ? 'YouTube Shorts / TikTok / Reels (9:16 vertical, fast-paced, under 60 seconds)' : 'Long-Form YouTube Video (16:9 horizontal, 8-12 minutes)'}
- Topic: "${options.topic}"
- Niche: "${options.niche || 'General'}"
- Tone: "${options.tone || 'Viral & High-CTR'}"

${buildLanguageDirective(language)}

${
  isShorts
    ? 'Create 4-6 scenes with 20-40 spoken words each, totaling 45-58 seconds.'
    : 'Create 6-8 scenes with 110-170 spoken words each, totaling 8-12 minutes.'
}

Return JSON in exactly this shape, with every field filled with real content:
{
  "estimatedDuration": "string",
  "hookSummary": "string",
  "scriptScenes": [
    {
      "timecode": "string",
      "sceneName": "string",
      "visualDirection": "specific B-roll, camera movement, on-screen text graphics",
      "audioNarration": "exact spoken words",
      "soundEffect": "SFX cue"
    }
  ],
  "title": { "title": "under 60 chars", "charCount": 0, "ctrScore": 0, "hookType": "string", "reason": "string" },
  "description": {
    "hookLines": "string",
    "chapters": [{ "time": "00:00", "title": "string" }],
    "summary": "string",
    "bulletPoints": ["string"],
    "cta": "string",
    "hashtags": ["#tag1"]
  },
  "thumbnail": {
    "boldText": "string",
    "subText": "string",
    "badgeText": "string",
    "visualPrompt": "string",
    "colorScheme": { "background": "#121212", "text": "#FFDF00", "accent": "#0070F3" },
    "compositionTip": "string"
  }
}`;

  const parsed = await callMistral(apiKey, prompt, 0.8, callOptions.signal);
  return normalizeScriptPackage(parsed, format, options);
}

export async function callMistralAI(
  apiKey: string,
  options: GenerationOptions,
  callOptions: MistralCallOptions = {}
): Promise<SuiteResult> {
  const prompt = `You are an elite YouTube Growth Strategist & Algorithm Engineer.
The user wants to generate complete high-CTR YouTube metadata for:
- Video Topic: "${options.topic}"
- Niche: "${options.niche || 'General'}"
- Tone: "${options.tone || 'Viral & High-CTR'}"
- Target Audience: "${options.targetAudience || 'Content Creators'}"
- Extra Keywords: "${options.keywords || 'None'}"
- Language: ${normalizeLanguage(options.language)}

${buildLanguageDirective(options.language)}

Return JSON with 5 distinct titles and every field filled:
{
  "titles": [
    { "title": "under 60 chars", "charCount": 0, "ctrScore": 90, "hookType": "string", "reason": "string" }
  ],
  "description": {
    "hookLines": "first 2-3 lines",
    "chapters": [{ "time": "00:00", "title": "string" }],
    "summary": "string",
    "bulletPoints": ["string"],
    "cta": "string",
    "hashtags": ["#tag1"]
  },
  "thumbnail": {
    "boldText": "2-4 words max, punchy",
    "subText": "string",
    "badgeText": "e.g. MUST WATCH",
    "visualPrompt": "detailed image generation prompt for FLUX",
    "colorScheme": { "background": "#121212", "text": "#FFDF00", "accent": "#0070F3" },
    "compositionTip": "string"
  }
}`;

  const parsed = await callMistral(apiKey, prompt, 0.8, callOptions.signal);
  return normalizeSuiteResult(parsed, options);
}
