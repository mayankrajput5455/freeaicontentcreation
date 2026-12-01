import fs from 'node:fs';
import type {
  GenerationOptions,
  FullScriptPackage,
  VideoFormat,
  SuiteResult,
} from './types';
import {
  callGeminiScriptPackage,
  callGeminiMetadata,
  callGeminiThumbnail,
  type ThumbnailPromptInput,
} from './gemini';
import { callMistralAIScriptPackage, callMistralAI, generateMockScriptPackage, generateMockResults } from './mistral';

function getEnvVar(key: string): string {
  try {
    if (typeof import.meta !== 'undefined' && (import.meta as any).env?.[key]) {
      return (import.meta as any).env[key];
    }
  } catch {}

  if (typeof process !== 'undefined' && process.env?.[key]) {
    return process.env[key]!;
  }

  try {
    if (fs.existsSync('.env')) {
      const content = fs.readFileSync('.env', 'utf-8');
      const match = content.match(new RegExp(`^${key}=(.*)$`, 'm'));
      if (match && match[1]) {
        return match[1].trim();
      }
    }
  } catch {}

  return '';
}

export async function generateScriptWithAI(
  format: VideoFormat,
  options: GenerationOptions,
  customApiKey?: string
): Promise<{ package: FullScriptPackage; provider: 'gemini' | 'mistral' | 'fallback' }> {
  const geminiKey =
    (customApiKey && (customApiKey.startsWith('AIza') || customApiKey.startsWith('AQ.') || customApiKey.length > 35)
      ? customApiKey
      : '') ||
    getEnvVar('GEMINI_API_KEY');

  const mistralKey =
    (customApiKey && !customApiKey.startsWith('AIza') && !customApiKey.startsWith('AQ.') && customApiKey.length <= 35
      ? customApiKey
      : '') ||
    getEnvVar('MISTRAL_API_KEY');

  if (geminiKey) {
    try {
      const pkg = await callGeminiScriptPackage(geminiKey, format, options);
      return { package: pkg, provider: 'gemini' };
    } catch (err) {
      console.warn('Gemini script generation failed, trying secondary provider:', err);
    }
  }

  if (mistralKey) {
    try {
      const pkg = await callMistralAIScriptPackage(mistralKey, format, options);
      return { package: pkg, provider: 'mistral' };
    } catch (err) {
      console.warn('Mistral script generation failed, using dynamic engine:', err);
    }
  }

  const pkg = generateMockScriptPackage(format, options);
  return { package: pkg, provider: 'fallback' };
}

export async function generateMetadataWithAI(
  options: GenerationOptions,
  customApiKey?: string
): Promise<{ data: SuiteResult; provider: 'gemini' | 'mistral' | 'fallback' }> {
  const geminiKey =
    (customApiKey && (customApiKey.startsWith('AIza') || customApiKey.startsWith('AQ.') || customApiKey.length > 35)
      ? customApiKey
      : '') ||
    getEnvVar('GEMINI_API_KEY');

  const mistralKey =
    (customApiKey && !customApiKey.startsWith('AIza') && !customApiKey.startsWith('AQ.') && customApiKey.length <= 35
      ? customApiKey
      : '') ||
    getEnvVar('MISTRAL_API_KEY');

  if (geminiKey) {
    try {
      const data = await callGeminiMetadata(geminiKey, options);
      return { data, provider: 'gemini' };
    } catch (err) {
      console.warn('Gemini metadata call failed, trying secondary:', err);
    }
  }

  if (mistralKey) {
    try {
      const data = await callMistralAI(mistralKey, options);
      return { data, provider: 'mistral' };
    } catch (err) {
      console.warn('Mistral metadata call failed, using dynamic engine:', err);
    }
  }

  const data = generateMockResults(options);
  return { data, provider: 'fallback' };
}

export async function generateThumbnailWithAI(
  input: ThumbnailPromptInput,
  customApiKey?: string
): Promise<{ data: any; provider: 'gemini' | 'mistral' | 'fallback' }> {
  const geminiKey =
    (customApiKey && (customApiKey.startsWith('AIza') || customApiKey.startsWith('AQ.') || customApiKey.length > 35)
      ? customApiKey
      : '') ||
    getEnvVar('GEMINI_API_KEY');

  if (geminiKey) {
    try {
      const res = await callGeminiThumbnail(geminiKey, input);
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

  const seed = Math.floor(Math.random() * 900000) + 100000;
  const visualPrompt = `Cinematic 16:9 YouTube thumbnail background for "${input.topic}". ${input.sceneSubject || ''} Dramatic atmospheric lighting, volumetric neon highlights, octane render, clear negative space on left side for text, 8k resolution, no text.`;
  const cleanPrompt = encodeURIComponent(visualPrompt);
  const aiImageUrl = `https://image.pollinations.ai/prompt/${cleanPrompt}?width=1280&height=720&model=flux&nologo=true&seed=${seed}`;

  return {
    data: {
      headline: "DON'T DO THIS!",
      highlightWord: "THIS!",
      sublabel: 'The 2026 Blueprint',
      badgeText: 'MUST WATCH',
      statPill: '+312% CTR',
      visualPrompt,
      themePreset: 'dark-yellow',
      archetype: input.archetype || 'mrbeast',
      compositionTip: 'Place subject on the right; keep bold yellow text inside left safe boundary.',
      aiImageUrl,
      seed,
    },
    provider: 'fallback',
  };
}
