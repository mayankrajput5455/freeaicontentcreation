import type {
  GenerationOptions,
  FullScriptPackage,
  VideoFormat,
  SuiteResult,
  DescriptionResult,
} from './types';
import { getServerEnv } from './env';
import {
  callGeminiScriptPackage,
  callGeminiMetadata,
  callGeminiThumbnail,
  type ThumbnailPromptInput,
} from './gemini';
import {
  callMistralAIScriptPackage,
  callMistralAI,
  generateMockScriptPackage,
  generateMockResults,
} from './mistral';
import { buildFallbackDescriptionFields, buildFallbackThumbnailPrompt, buildFallbackTitles } from './fallback-content';
import { buildDescriptionText } from './description';

type ProviderName = 'gemini' | 'mistral' | 'fallback';

const GEMINI_TOTAL_BUDGET_MS = 55_000;

function getEnvVar(key: string): string {
  return getServerEnv(key);
}

function looksLikeGeminiKey(key: string): boolean {
  return key.startsWith('AIza') || key.startsWith('AQ.') || key.length > 40;
}

function uniqueKeys(keys: string[]): string[] {
  return [...new Set(keys.map((key) => key.trim()).filter(Boolean))];
}

function geminiKeys(customApiKey?: string): string[] {
  const custom = (customApiKey || '').trim();
  return uniqueKeys([
    custom && looksLikeGeminiKey(custom) ? custom : '',
    getEnvVar('GEMINI_API_KEY'),
  ]);
}

function mistralKeys(customApiKey?: string): string[] {
  const custom = (customApiKey || '').trim();
  return uniqueKeys([
    custom && !looksLikeGeminiKey(custom) && custom.length >= 20 ? custom : '',
    getEnvVar('MISTRAL_API_KEY'),
  ]);
}

function describeError(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

function isAbortError(err: unknown): boolean {
  const message = describeError(err).toLowerCase();
  return message.includes('cancel') || message.includes('abort');
}

/** Absolute last resort, guaranteed to return a renderable package. */
function minimalScriptPackage(format: VideoFormat, options: GenerationOptions): FullScriptPackage {
  const topic = (options.topic || 'Your Video Topic').trim();
  const fields = buildFallbackDescriptionFields(options);
  const description: DescriptionResult = {
    ...fields,
    chapters:
      format === 'long'
        ? [
            { time: '00:00', title: 'Introduction' },
            { time: '01:30', title: 'The Core Idea' },
            { time: '03:30', title: 'How To Apply It' },
            { time: '06:00', title: 'Common Mistakes' },
            { time: '08:00', title: 'Next Steps' },
          ]
        : [],
    hashtags: ['#YouTube', '#CreatorTips', '#HowTo'],
    rawText: '',
  };
  description.rawText = buildDescriptionText(description);

  const narration = fields.hookLines;

  return {
    format,
    topic,
    estimatedDuration: format === 'shorts' ? '0:45' : '5:00 min',
    wordCount: narration.split(/\s+/).filter(Boolean).length,
    hookSummary:
      format === 'shorts'
        ? 'Fast hook + one clear takeaway + loop outro'
        : 'Clear promise + step-by-step explanation + next-step CTA',
    scriptScenes: [
      {
        timecode: format === 'shorts' ? '0:00 - 0:45' : '0:00 - 5:00',
        sceneName: format === 'shorts' ? 'Hook and payoff' : 'Main explanation',
        visualDirection: 'On-camera host with supporting B-roll, on-screen captions for key words.',
        audioNarration: narration,
        soundEffect: 'Subtle transition whoosh',
      },
    ],
    fullNarrationText: narration,
    title: buildFallbackTitles(options)[0],
    description,
    thumbnail: {
      boldText: format === 'shorts' ? 'STOP DOING THIS!' : 'THE BLUEPRINT',
      subText: 'The 2026 Strategy',
      badgeText: 'MUST WATCH',
      visualPrompt: buildFallbackThumbnailPrompt(options, format === 'shorts'),
      colorScheme: { background: '#121212', text: '#FFDF00', accent: '#0070F3' },
      compositionTip: 'Keep the subject on the right and bold text inside the left safe area.',
      aspectRatio: format === 'shorts' ? '9:16' : '16:9',
    },
  };
}

function safeMockScriptPackage(format: VideoFormat, options: GenerationOptions): FullScriptPackage {
  try {
    return generateMockScriptPackage(format, options);
  } catch (err) {
    console.error('Fallback script generator failed, using minimal package:', err);
    return minimalScriptPackage(format, options);
  }
}

function minimalSuite(options: GenerationOptions): SuiteResult {
  const fields = buildFallbackDescriptionFields(options);
  const description: DescriptionResult = {
    ...fields,
    chapters: [
      { time: '00:00', title: 'The Hook' },
      { time: '02:00', title: 'The Framework' },
      { time: '05:00', title: 'The Proof' },
      { time: '08:00', title: 'Next Steps' },
    ],
    hashtags: ['#YouTube', '#ContentCreator', '#VideoTips'],
    rawText: '',
  };
  description.rawText = buildDescriptionText(description);

  return {
    topic: (options.topic || 'Untitled').trim(),
    titles: buildFallbackTitles(options),
    description,
    thumbnail: {
      boldText: 'THE BLUEPRINT',
      subText: 'The 2026 Strategy',
      badgeText: 'MUST WATCH',
      visualPrompt: buildFallbackThumbnailPrompt(options, false),
      colorScheme: { background: '#121212', text: '#FFDF00', accent: '#0070F3' },
      compositionTip: 'Keep the subject on the right and bold text inside the left safe area.',
      aspectRatio: '16:9',
    },
  };
}

export async function generateScriptWithAI(
  format: VideoFormat,
  options: GenerationOptions,
  customApiKey?: string,
  signal?: AbortSignal
): Promise<{ package: FullScriptPackage; provider: ProviderName }> {
  const gKeys = geminiKeys(customApiKey);

  for (let index = 0; index < gKeys.length; index++) {
    const key = gKeys[index];
    const budget =
      gKeys.length === 1
        ? GEMINI_TOTAL_BUDGET_MS
        : index === 0
          ? Math.min(30_000, GEMINI_TOTAL_BUDGET_MS)
          : GEMINI_TOTAL_BUDGET_MS - Math.min(30_000, GEMINI_TOTAL_BUDGET_MS);

    try {
      const pkg = await callGeminiScriptPackage(key, format, options, {
        signal,
        deadline: Date.now() + Math.max(10_000, budget),
      });
      return { package: pkg, provider: 'gemini' };
    } catch (err) {
      if (isAbortError(err)) throw err;
      console.warn('Gemini script generation failed, trying the next provider:', describeError(err));
    }
  }

  const mKeys = mistralKeys(customApiKey);

  for (const key of mKeys) {
    try {
      const pkg = await callMistralAIScriptPackage(key, format, options, { signal });
      return { package: pkg, provider: 'mistral' };
    } catch (err) {
      if (isAbortError(err)) throw err;
      console.warn('Mistral script generation failed, using the built-in engine:', describeError(err));
    }
  }

  return { package: safeMockScriptPackage(format, options), provider: 'fallback' };
}

export async function generateMetadataWithAI(
  options: GenerationOptions,
  customApiKey?: string,
  signal?: AbortSignal
): Promise<{ data: SuiteResult; provider: ProviderName }> {
  const gKeys = geminiKeys(customApiKey);

  for (let index = 0; index < gKeys.length; index++) {
    const key = gKeys[index];
    const budget =
      gKeys.length === 1
        ? GEMINI_TOTAL_BUDGET_MS
        : index === 0
          ? Math.min(30_000, GEMINI_TOTAL_BUDGET_MS)
          : GEMINI_TOTAL_BUDGET_MS - Math.min(30_000, GEMINI_TOTAL_BUDGET_MS);

    try {
      const data = await callGeminiMetadata(key, options, {
        signal,
        deadline: Date.now() + Math.max(10_000, budget),
      });
      return { data, provider: 'gemini' };
    } catch (err) {
      if (isAbortError(err)) throw err;
      console.warn('Gemini metadata call failed, trying the next provider:', describeError(err));
    }
  }

  const mKeys = mistralKeys(customApiKey);

  for (const key of mKeys) {
    try {
      const data = await callMistralAI(key, options, { signal });
      return { data, provider: 'mistral' };
    } catch (err) {
      if (isAbortError(err)) throw err;
      console.warn('Mistral metadata call failed, using the built-in engine:', describeError(err));
    }
  }

  try {
    return { data: generateMockResults(options), provider: 'fallback' };
  } catch (err) {
    console.error('Fallback metadata generator failed, using minimal suite:', err);
    return { data: minimalSuite(options), provider: 'fallback' };
  }
}

export async function generateThumbnailWithAI(
  input: ThumbnailPromptInput,
  customApiKey?: string,
  signal?: AbortSignal
): Promise<{ data: any; provider: ProviderName }> {
  const gKeys = geminiKeys(customApiKey);

  for (const key of gKeys) {
    try {
      const res = await callGeminiThumbnail(key, input, {
        signal,
        deadline: Date.now() + Math.min(GEMINI_TOTAL_BUDGET_MS, 40_000),
      });
      const seed = Math.floor(Math.random() * 900000) + 100000;
      const cleanPrompt = encodeURIComponent(res.visualPrompt.trim());
      const aiImageUrl = `https://image.pollinations.ai/prompt/${cleanPrompt}?width=1280&height=720&model=flux&nologo=true&seed=${seed}`;
      return {
        data: { ...res, aiImageUrl, seed },
        provider: 'gemini',
      };
    } catch (err) {
      if (isAbortError(err)) throw err;
      console.warn('Gemini thumbnail call failed, using the built-in engine:', describeError(err));
    }
  }

  const seed = Math.floor(Math.random() * 900000) + 100000;
  const visualPrompt =
    input.sceneSubject?.trim() ||
    buildFallbackThumbnailPrompt(
      { topic: input.topic, niche: input.niche, language: 'English' },
      false
    );

  const cleanPrompt = encodeURIComponent(visualPrompt);
  const aiImageUrl = `https://image.pollinations.ai/prompt/${cleanPrompt}?width=1280&height=720&model=flux&nologo=true&seed=${seed}`;

  return {
    data: {
      headline: "DON'T DO THIS!",
      highlightWord: 'THIS!',
      sublabel: 'The 2026 Blueprint',
      badgeText: 'MUST WATCH',
      statPill: '2026 UPDATE',
      visualPrompt,
      themePreset: 'dark-yellow',
      archetype: input.archetype || 'mrbeast',
      compositionTip: 'Place the subject on the right; keep bold text inside the left safe boundary.',
      aiImageUrl,
      seed,
    },
    provider: 'fallback',
  };
}
