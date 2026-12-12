import type {
  DescriptionResult,
  FullScriptPackage,
  GenerationOptions,
  ScriptScene,
  SuiteResult,
  ThumbnailConcept,
  TitleResult,
  VideoFormat,
} from './types';
import { asArray, asNumber, asText, clamp, clampTitle, firstText, parseLooseJson } from './llm-json';
import {
  buildDescriptionText,
  deriveHashtags,
  normalizeChapterList,
  normalizeHashtags,
  normalizeTimestamp,
} from './description';
import {
  buildFallbackDescriptionFields,
  buildFallbackScenes,
  buildFallbackThumbnailPrompt,
  buildFallbackTitles,
} from './fallback-content';
import { formatDurationLabel, normalizeLanguage, wordsPerMinute } from './language';

const WRAPPER_KEYS = [
  'scriptPackage',
  'script_package',
  'package',
  'data',
  'result',
  'output',
  'response',
  'script',
  'videoScript',
  'metadata',
  'generated',
];
const SCENE_KEYS = [
  'scriptScenes',
  'script_scenes',
  'scenes',
  'segments',
  'sections',
  'beats',
  'timeline',
  'storyboard',
  'acts',
  'parts',
];
const NARRATION_KEYS = [
  'audioNarration',
  'audio_narration',
  'narration',
  'narrationText',
  'narration_text',
  'voiceover',
  'voiceOver',
  'voice_over',
  'voiceoverText',
  'spokenNarration',
  'spoken',
  'spokenScript',
  'scriptText',
  'script',
  'dialogue',
  'paragraph',
  'line',
  'lines',
  'text',
  'content',
  'audio',
];

const DEFAULT_COLORS = { background: '#121212', text: '#FFDF00', accent: '#0070F3' };

function looksLikePackage(value: unknown): boolean {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return ['title', 'titles', 'description', 'thumbnail', 'scriptScenes', 'estimatedDuration'].some(
    (key) => key in record
  );
}

function unwrap(value: unknown, depth = 0): any {
  if (!value || typeof value !== 'object' || Array.isArray(value) || depth > 3) return value;
  if (looksLikePackage(value)) return value;

  const record = value as Record<string, unknown>;

  for (const key of WRAPPER_KEYS) {
    const child = record[key];
    if (child && typeof child === 'object' && !Array.isArray(child)) {
      return unwrap(child, depth + 1);
    }
  }
  return value;
}

/** Accept raw text too: parse it as JSON if possible, otherwise keep it. */
function coerceInput(value: unknown): any {
  if (typeof value !== 'string') return value;
  try {
    return parseLooseJson(value);
  } catch {
    return value;
  }
}

function pickString(source: unknown, keys: string[]): string {
  if (!source || typeof source !== 'object') return '';
  const record = source as Record<string, unknown>;

  for (const key of keys) {
    const value = record[key];
    const direct = asText(value);
    if (direct) return direct;

    if (Array.isArray(value)) {
      const joined = value.map((item) => asText(item)).filter(Boolean).join(' ');
      if (joined) return joined;
    }

    if (value && typeof value === 'object') {
      const nested = firstText(value, ['text', 'content', 'value', 'narration', 'description', 'prompt']);
      if (nested) return nested;
    }
  }

  return '';
}

export function countWords(text: string): number {
  if (!text) return 0;
  const charBased = /[\u0E00-\u0E7F\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uAC00-\uD7AF]/g;
  const chars = (text.match(charBased) || []).length;
  const rest = text.replace(charBased, ' ').split(/\s+/).filter(Boolean).length;
  return chars + rest;
}

function findScenes(value: unknown, depth = 0): unknown[] {
  if (!value || typeof value !== 'object' || depth > 3) return [];

  if (Array.isArray(value)) {
    return value.filter((item) => item && (typeof item === 'string' || typeof item === 'object'));
  }

  const record = value as Record<string, unknown>;
  for (const key of SCENE_KEYS) {
    const candidate = record[key];
    if (Array.isArray(candidate) && candidate.length) return candidate;
  }

  for (const key of Object.keys(record)) {
    const child = record[key];
    if (child && typeof child === 'object' && !Array.isArray(child)) {
      const nested = findScenes(child, depth + 1);
      if (nested.length) return nested;
    }
  }

  return [];
}

function splitScriptIntoScenes(text: string): ScriptScene[] {
  const blocks = text
    .split(/\n\s*\n+/)
    .map((block) => block.trim())
    .filter((block) => block.length > 40);

  if (!blocks.length) return [];

  return blocks.map((block, index) => ({
    timecode: '',
    sceneName: `Scene ${index + 1}`,
    visualDirection: 'On-camera delivery with supporting B-roll and key-word captions.',
    audioNarration: block,
    soundEffect: 'Subtle transition whoosh',
  }));
}

function toScene(raw: unknown, index: number): ScriptScene | null {
  if (typeof raw === 'string') {
    const narration = raw.trim();
    if (!narration) return null;
    return {
      timecode: '',
      sceneName: `Scene ${index + 1}`,
      visualDirection: 'On-camera delivery with supporting B-roll and key-word captions.',
      audioNarration: narration,
      soundEffect: 'Subtle transition whoosh',
    };
  }

  if (!raw || typeof raw !== 'object') return null;

  const record = raw as Record<string, unknown>;
  let narration = pickString(record, NARRATION_KEYS);
  if (!narration) {
    const lines = asArray(record.lines ?? record.paragraphs);
    narration = lines.map((line) => asText(line)).filter(Boolean).join(' ');
  }
  if (!narration) narration = asText(record.value);

  const cleanNarration = narration.replace(/^["“']|["”']$/g, '').trim();
  if (!cleanNarration) return null;

  const sceneName =
    pickString(record, [
      'sceneName',
      'scene_name',
      'name',
      'scene',
      'title',
      'heading',
      'sectionTitle',
      'section',
      'label',
      'part',
    ]) || `Scene ${index + 1}`;

  const visualDirection =
    pickString(record, [
      'visualDirection',
      'visual_direction',
      'visual',
      'visuals',
      'visualPrompt',
      'visualCue',
      'visualNotes',
      'bRoll',
      'b_roll',
      'broll',
      'camera',
      'shot',
      'shotDescription',
      'direction',
      'action',
    ]) || 'On-camera delivery with supporting B-roll and key-word captions.';

  const soundEffect =
    pickString(record, ['soundEffect', 'sound_effect', 'sfx', 'sfxCue', 'sound', 'soundDesign', 'audioEffect']) ||
    'Subtle transition whoosh';

  const timecode = pickString(record, ['timecode', 'timeCode', 'time', 'timestamp', 'range', 'duration']);

  return {
    timecode,
    sceneName,
    visualDirection,
    audioNarration: cleanNarration,
    soundEffect,
  };
}

function timeLabel(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, '0')}`;
}

function assignTimecodes(scenes: ScriptScene[], language: string): ScriptScene[] {
  if (scenes.length && scenes.every((scene) => scene.timecode)) return scenes;

  const wpm = wordsPerMinute(language);
  let elapsed = 0;

  return scenes.map((scene) => {
    const seconds = Math.max(2, Math.round((countWords(scene.audioNarration) / wpm) * 60));
    const timecode = `${timeLabel(elapsed)} - ${timeLabel(elapsed + seconds)}`;
    elapsed += seconds;
    return { ...scene, timecode };
  });
}

function normalizeTitle(raw: unknown, options: GenerationOptions): TitleResult {
  const fallback = buildFallbackTitles(options)[0];
  const source = typeof raw === 'string' ? { title: raw } : raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};

  const picked = pickString(source, ['title', 'text', 'headline', 'name', 'value']);
  const title = clampTitle(picked, 60) || fallback.title;

  return {
    title,
    charCount: title.length,
    ctrScore: clamp(Math.round(asNumber(source.ctrScore ?? source.ctr ?? source.score, 92)), 60, 99),
    hookType: pickString(source, ['hookType', 'hook_type', 'angle', 'type']) || 'Curiosity Gap',
    reason:
      pickString(source, ['reason', 'why', 'rationale']) ||
      'Front-loads the topic keyword while leaving the payoff open, which keeps the click-through rate high.',
  };
}

function normalizeBullets(value: unknown, fallback: string[]): string[] {
  const items = asArray(value)
    .map((item) => {
      if (typeof item === 'string') return item.trim();
      if (item && typeof item === 'object') return pickString(item, ['point', 'text', 'title', 'value', 'content']);
      return '';
    })
    .filter(Boolean);

  return items.length ? items.slice(0, 8) : fallback;
}

export function normalizeDescription(
  raw: unknown,
  options: GenerationOptions,
  scenes: ScriptScene[],
  format: VideoFormat
): DescriptionResult {
  const fallback = buildFallbackDescriptionFields(options);
  const source = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};

  const asPlainText = typeof raw === 'string' ? raw.trim() : '';
  const hookLines =
    pickString(source, ['hookLines', 'hook_lines', 'hook', 'intro', 'teaser']) ||
    (asPlainText ? asPlainText.split(/\n\s*\n/).slice(0, 2).join('\n\n') : '') ||
    fallback.hookLines;

  const summary =
    pickString(source, ['summary', 'overview', 'about']) ||
    (asPlainText ? asPlainText.split(/\n\s*\n/).slice(2).join('\n\n') : '') ||
    fallback.summary;

  let chapters = normalizeChapterList(source.chapters ?? source.timestamps ?? source.segments);

  if (!chapters.length && format === 'long' && scenes.length) {
    chapters = scenes.map((scene, index) => ({
      time: normalizeTimestamp(scene.timecode) || '00:00',
      title:
        scene.sceneName.replace(/^(scene|सीन|भाग)\s*\d+\s*[:.\-]\s*/i, '').trim() ||
        `Part ${index + 1}`,
    }));
  }

  if (!chapters.length && format === 'long') {
    chapters = [
      { time: '00:00', title: 'The Hook' },
      { time: '02:00', title: 'The Framework' },
      { time: '05:00', title: 'The Proof' },
      { time: '08:00', title: 'The Checklist' },
    ];
  }

  const hashtags = normalizeHashtags(
    source.hashtags ?? source.tags,
    deriveHashtags(options.topic || '', options.niche || '', options.language || 'English')
  );

  const description: DescriptionResult = {
    hookLines,
    chapters,
    summary,
    bulletPoints: normalizeBullets(source.bulletPoints ?? source.bullets ?? source.takeaways, fallback.bulletPoints),
    cta: pickString(source, ['cta', 'callToAction', 'call_to_action', 'outro']) || fallback.cta,
    hashtags,
    rawText: '',
  };

  description.rawText = buildDescriptionText(description);
  return description;
}

function normalizeColorScheme(value: unknown): ThumbnailConcept['colorScheme'] {
  const source = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  const hex = (input: unknown, fallback: string) => {
    const text = asText(input);
    return /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(text) ? text : fallback;
  };

  return {
    background: hex(source.background ?? source.bg, DEFAULT_COLORS.background),
    text: hex(source.text ?? source.primary, DEFAULT_COLORS.text),
    accent: hex(source.accent ?? source.highlight, DEFAULT_COLORS.accent),
  };
}

export function normalizeScriptThumbnail(
  raw: unknown,
  options: GenerationOptions,
  format: VideoFormat
): ThumbnailConcept {
  const source = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const boldText =
    pickString(source, ['boldText', 'bold_text', 'headline', 'text', 'title', 'mainText']) ||
    (format === 'shorts' ? 'STOP DOING THIS!' : 'THE BLUEPRINT');

  return {
    boldText,
    subText: pickString(source, ['subText', 'sub_text', 'sublabel', 'subtitle', 'subline']) || 'The 2026 Strategy',
    badgeText: pickString(source, ['badgeText', 'badge_text', 'badge', 'sticker']) || 'MUST WATCH',
    visualPrompt:
      pickString(source, ['visualPrompt', 'visual_prompt', 'prompt', 'imagePrompt', 'image']) ||
      buildFallbackThumbnailPrompt(options, format === 'shorts'),
    colorScheme: normalizeColorScheme(source.colorScheme ?? source.colors),
    compositionTip:
      pickString(source, ['compositionTip', 'composition_tip', 'composition', 'layoutTip']) ||
      'Keep the subject on the right and the bold text inside the left safe area, away from the duration badge.',
    aspectRatio: format === 'shorts' ? '9:16' : '16:9',
  };
}

export interface NormalizedScriptOptions {
  /** Reject suspiciously short long-form output so the caller can try another model. */
  minWords?: number;
}

export function normalizeScriptPackage(
  parsedRaw: unknown,
  format: VideoFormat,
  options: GenerationOptions
): FullScriptPackage {
  const parsed = unwrap(coerceInput(parsedRaw) ?? {});
  const language = normalizeLanguage(options.language);

  let rawScenes = findScenes(parsed);

  if (!rawScenes.length && typeof parsed === 'string') {
    rawScenes = splitScriptIntoScenes(parsed);
  }

  if (!rawScenes.length && parsed && typeof parsed === 'object') {
    const record = parsed as Record<string, unknown>;
    const scriptText = firstText(record, ['fullScript', 'full_script', 'fullNarration', 'narration', 'script', 'transcript']);
    if (scriptText) rawScenes = splitScriptIntoScenes(scriptText);
  }

  const scenes = rawScenes
    .map((scene, index) => toScene(scene, index))
    .filter((scene): scene is ScriptScene => Boolean(scene));

  if (!scenes.length) {
    throw new Error('The AI response did not contain any usable script scenes');
  }

  const timedScenes = assignTimecodes(scenes, language);
  const fullNarrationText = timedScenes.map((scene) => scene.audioNarration).join('\n\n');
  const wordCount = countWords(fullNarrationText);

  const titleSource = (parsed as Record<string, unknown>)?.title;
  const descriptionSource = (parsed as Record<string, unknown>)?.description;
  const thumbnailSource = (parsed as Record<string, unknown>)?.thumbnail;

  return {
    format,
    topic: (options.topic || '').trim() || 'Untitled Script',
    estimatedDuration: formatDurationLabel(wordCount, format, language),
    wordCount,
    hookSummary:
      pickString(parsed as Record<string, unknown>, ['hookSummary', 'hook_summary', 'hookStrategy', 'strategy']) ||
      (format === 'shorts' ? 'Fast pattern interrupt + one clear payoff' : 'Cold open promise + proof loop + checklist CTA'),
    scriptScenes: timedScenes,
    fullNarrationText,
    title: normalizeTitle(titleSource, options),
    description: normalizeDescription(descriptionSource, options, timedScenes, format),
    thumbnail: normalizeScriptThumbnail(thumbnailSource, options, format),
  };
}

export function normalizeSuiteResult(parsedRaw: unknown, options: GenerationOptions): SuiteResult {
  const parsed = unwrap(coerceInput(parsedRaw) ?? {});
  const record = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : {};

  const fallbackTitles = buildFallbackTitles(options);
  const rawTitles: unknown[] = Array.isArray(parsed)
    ? parsed
    : asArray(record.titles ?? record.titleVariations ?? record.title_ideas);

  const titles = rawTitles
    .map((item) => {
      const source = typeof item === 'string' ? { title: item } : item;
      if (!source || typeof source !== 'object') return null;
      const normalized = normalizeTitle(source, options);
      return normalized.title ? normalized : null;
    })
    .filter((item): item is TitleResult => Boolean(item));

  const seen = new Set(titles.map((title) => title.title.toLowerCase()));
  for (const fallback of fallbackTitles) {
    if (titles.length >= 5) break;
    if (!seen.has(fallback.title.toLowerCase())) {
      titles.push(fallback);
      seen.add(fallback.title.toLowerCase());
    }
  }

  const thumbnailSource = record.thumbnail ?? record.thumbnailConcept ?? record.cover;
  const thumbnail = normalizeScriptThumbnail(thumbnailSource, options, 'long');
  const headline = pickString(thumbnailSource, ['headline', 'boldText', 'text', 'title']);
  const sublabel = pickString(thumbnailSource, ['sublabel', 'subText', 'subtitle']);
  const themePreset = pickString(thumbnailSource, ['themePreset', 'theme', 'preset']) || 'dark-yellow';

  return {
    topic: (options.topic || '').trim() || 'Untitled',
    titles: titles.slice(0, 6),
    description: normalizeDescription(record.description, options, [], 'long'),
    thumbnail: {
      ...thumbnail,
      headline: headline || thumbnail.boldText,
      sublabel: sublabel || thumbnail.subText,
      themePreset,
    },
  };
}

export function isLowQualityScript(pkg: FullScriptPackage, minWords: number): boolean {
  return pkg.wordCount < minWords;
}
