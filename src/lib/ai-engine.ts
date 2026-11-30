import type {
  GenerationOptions,
  FullScriptPackage,
  VideoFormat,
  SuiteResult,
} from './types';
import { callGeminiScriptPackage, callGeminiMetadata, callGeminiThumbnail } from './gemini';
import { callMistralAIScriptPackage, callMistralAI, generateMockScriptPackage, generateMockResults } from './mistral';

/**
 * Universal AI Script Generator: Prefers Gemini -> Falls back to Mistral -> Falls back to dynamic creator engine
 */
export async function generateScriptWithAI(
  format: VideoFormat,
  options: GenerationOptions,
  customApiKey?: string
): Promise<{ package: FullScriptPackage; provider: 'gemini' | 'mistral' | 'fallback' }> {
  const geminiKey =
    (customApiKey && (customApiKey.startsWith('AIza') || customApiKey.startsWith('AQ.') || customApiKey.length > 35)
      ? customApiKey
      : '') ||
    process.env.GEMINI_API_KEY ||
    '';

  const mistralKey =
    (customApiKey && !customApiKey.startsWith('AIza') && !customApiKey.startsWith('AQ.') && customApiKey.length <= 35
      ? customApiKey
      : '') ||
    process.env.MISTRAL_API_KEY ||
    '';

  // 1. Try Gemini API first (delivers deepest, highest-quality creator scripts)
  if (geminiKey) {
    try {
      const pkg = await callGeminiScriptPackage(geminiKey, format, options);
      return { package: pkg, provider: 'gemini' };
    } catch (err) {
      console.warn('Gemini script generation failed, trying secondary provider:', err);
    }
  }

  // 2. Try Mistral API
  if (mistralKey) {
    try {
      const pkg = await callMistralAIScriptPackage(mistralKey, format, options);
      return { package: pkg, provider: 'mistral' };
    } catch (err) {
      console.warn('Mistral script generation failed, using dynamic engine:', err);
    }
  }

  // 3. Dynamic Creator Engine fallback
  const pkg = generateMockScriptPackage(format, options);
  return { package: pkg, provider: 'fallback' };
}

/**
 * Universal AI Metadata Generator: Titles, SEO Description & Thumbnails
 */
export async function generateMetadataWithAI(
  options: GenerationOptions,
  customApiKey?: string
): Promise<{ data: SuiteResult; provider: 'gemini' | 'mistral' | 'fallback' }> {
  const geminiKey =
    (customApiKey && (customApiKey.startsWith('AIza') || customApiKey.startsWith('AQ.') || customApiKey.length > 35)
      ? customApiKey
      : '') ||
    process.env.GEMINI_API_KEY ||
    '';

  const mistralKey =
    (customApiKey && !customApiKey.startsWith('AIza') && !customApiKey.startsWith('AQ.') && customApiKey.length <= 35
      ? customApiKey
      : '') ||
    process.env.MISTRAL_API_KEY ||
    '';

  // 1. Try Gemini
  if (geminiKey) {
    try {
      const data = await callGeminiMetadata(geminiKey, options);
      return { data, provider: 'gemini' };
    } catch (err) {
      console.warn('Gemini metadata call failed, trying secondary:', err);
    }
  }

  // 2. Try Mistral
  if (mistralKey) {
    try {
      const data = await callMistralAI(mistralKey, options);
      return { data, provider: 'mistral' };
    } catch (err) {
      console.warn('Mistral metadata call failed, using dynamic engine:', err);
    }
  }

  // 3. Fallback
  const data = generateMockResults(options);
  return { data, provider: 'fallback' };
}

/**
 * Universal AI Thumbnail Concept Generator
 */
export async function generateThumbnailWithAI(
  topic: string,
  niche: string,
  style: string,
  hasSubject: boolean,
  customApiKey?: string
): Promise<{ data: any; provider: 'gemini' | 'mistral' | 'fallback' }> {
  const geminiKey =
    (customApiKey && (customApiKey.startsWith('AIza') || customApiKey.startsWith('AQ.') || customApiKey.length > 35)
      ? customApiKey
      : '') ||
    process.env.GEMINI_API_KEY ||
    '';

  // 1. Try Gemini
  if (geminiKey) {
    try {
      const res = await callGeminiThumbnail(geminiKey, topic, niche, style, hasSubject);
      const seed = Math.floor(Math.random() * 900000) + 100000;
      const cleanPrompt = encodeURIComponent(res.visualPrompt.trim());
      const aiImageUrl = `https://image.pollinations.ai/prompt/${cleanPrompt}?width=1280&height=720&model=flux&nologo=true&seed=${seed}`;
      return {
        data: { ...res, aiImageUrl, seed },
        provider: 'gemini',
      };
    } catch (err) {
      console.warn('Gemini thumbnail call failed, trying secondary:', err);
    }
  }

  // Fallback to high-retention procedural output
  const seed = Math.floor(Math.random() * 900000) + 100000;
  const visualPrompt = `Cinematic 16:9 YouTube thumbnail background for "${topic}". Dramatic atmospheric lighting, volumetric neon highlights, octane render, clear negative space on left side for text, 8k resolution.`;
  const cleanPrompt = encodeURIComponent(visualPrompt);
  const aiImageUrl = `https://image.pollinations.ai/prompt/${cleanPrompt}?width=1280&height=720&model=flux&nologo=true&seed=${seed}`;

  return {
    data: {
      headline: "DON'T DO THIS!",
      sublabel: 'The 2026 Blueprint',
      badgeText: 'MUST WATCH',
      visualPrompt,
      themePreset: 'dark-yellow',
      compositionTip: 'Place subject on the right; keep bold yellow text inside left safe boundary.',
      aiImageUrl,
      seed,
    },
    provider: 'fallback',
  };
}
