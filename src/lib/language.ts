import type { VideoFormat } from './types';

export type LanguageKind = 'english' | 'hinglish' | 'hindi' | 'other';

export function normalizeLanguage(input?: string): string {
  const raw = (input || '').trim().replace(/\s+/g, ' ');
  if (!raw) return 'English';

  const lower = raw.toLowerCase();
  if (lower === 'hindi' || /^हिंदी$|^हिन्दी$/.test(raw)) return 'Hindi';
  if (lower.includes('hinglish')) return 'Hinglish';
  if (lower === 'en' || lower === 'english') return 'English';

  return raw.slice(0, 40);
}

export function languageKind(language?: string): LanguageKind {
  const lang = normalizeLanguage(language).toLowerCase();
  if (lang === 'english') return 'english';
  if (lang === 'hinglish') return 'hinglish';
  if (lang === 'hindi') return 'hindi';
  return 'other';
}

/**
 * Prompt fragment that keeps the spoken script in the requested language no
 * matter which language it is (not just English/Hindi/Hinglish).
 */
export function buildLanguageDirective(languageInput?: string): string {
  const language = normalizeLanguage(languageInput);
  const kind = languageKind(language);

  if (kind === 'hinglish') {
    return `LANGUAGE REQUIREMENT (HINGLISH): Write ALL spoken "audioNarration", "hookSummary", "title.title", "description" (hookLines, chapters, summary, bulletPoints, cta), and "thumbnail" text in natural, conversational Indian YouTuber HINGLISH (everyday spoken Hindi + English mixed smoothly using ONLY Roman/Latin letters, e.g., "Dosto aaj ke video mein hum dekhenge kaise aap free mein..."). Do NOT use Devanagari script. Keep "visualDirection" and "soundEffect" in clear English for the video editor.`;
  }

  if (kind === 'hindi') {
    return `LANGUAGE REQUIREMENT (HINDI): Write ALL spoken "audioNarration", "hookSummary", "title.title", "description" (hookLines, chapters, summary, bulletPoints, cta), and "thumbnail" text in natural, engaging spoken HINDI written in Devanagari script (हिंदी — e.g., "दोस्तों आज के इस वीडियो में हम जानेंगे..."). Keep "visualDirection" and "soundEffect" in clear English for the video editor.`;
  }

  if (kind === 'english') {
    return `LANGUAGE REQUIREMENT (ENGLISH): Write everything in natural, conversational, high-retention English.`;
  }

  return `LANGUAGE REQUIREMENT (${language.toUpperCase()}): Write ALL spoken "audioNarration", "hookSummary", "title.title", "description" (hookLines, chapters, summary, bulletPoints, cta), and "thumbnail" text in fluent, natural, conversational ${language}. Use the language's normal native script (for example Arabic, Bengali, Chinese, Cyrillic, Devanagari, Japanese, Korean, Tamil or Thai) — do NOT transliterate into Latin letters and do NOT reply in English. Keep "visualDirection" and "soundEffect" in clear English for the video editor.`;
}

/** Rough speaking speed used to estimate a script's runtime. */
export function wordsPerMinute(languageInput?: string): number {
  const language = normalizeLanguage(languageInput).toLowerCase();

  if (/hindi|hinglish|urdu|bengali|tamil|telugu|marathi|gujarati|punjabi|kannada|malayalam/.test(language)) {
    return 130;
  }
  if (/japanese|korean|chinese|mandarin|cantonese|thai/.test(language)) {
    return 260;
  }
  return 145;
}

export function formatDurationLabel(
  wordCount: number,
  format: VideoFormat,
  languageInput?: string
): string {
  const wpm = wordsPerMinute(languageInput);
  const totalSeconds = Math.max(3, Math.round((wordCount / wpm) * 60));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  if (format === 'shorts') {
    return `${minutes > 0 ? minutes : 0}:${String(seconds).padStart(2, '0')}`;
  }

  return `${minutes}:${String(seconds).padStart(2, '0')} min`;
}
