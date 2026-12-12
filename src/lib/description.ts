import type { DescriptionResult } from './types';

export const RESOURCE_BLOCK = '━━━━━━━━━━━━━━━━━━━━━━━━━━\n🔗 RESOURCES & FREE SUITE:\n• Free Creator Suite: https://freeaicontentcreator.com';

export function normalizeHashtag(tag: string): string {
  const cleaned = tag
    .replace(/^#+/, '')
    .replace(/[^\p{L}\p{N}_]/gu, '')
    .trim();
  return cleaned ? `#${cleaned}` : '';
}

export function normalizeHashtags(tags: unknown, fallback: string[] = []): string[] {
  const source = Array.isArray(tags)
    ? tags
    : typeof tags === 'string'
      ? tags.split(/[\s,]+/)
      : [];

  const normalized = source
    .map((tag) => normalizeHashtag(String(tag || '')))
    .filter(Boolean);

  const unique = [...new Set(normalized)];
  if (unique.length) return unique.slice(0, 10);
  return fallback.slice(0, 10);
}

export function deriveHashtags(topic: string, niche: string, language: string): string[] {
  const slug = (value: string) =>
    value
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^\p{L}\p{N}\s]/gu, '')
      .split(/\s+/)
      .filter((word) => word.length > 2)
      .slice(0, 2)
      .map((word) => word.replace(/\s+/g, ''));

  const tags = [...slug(topic), ...slug(niche), 'YouTube', 'CreatorTips'];
  if (/shorts|reel|tiktok/i.test(topic)) tags.unshift('Shorts');

  return normalizeHashtags(tags, ['#YouTube', '#ContentCreator', '#VideoTips']);
}

export function normalizeChapterList(raw: unknown): { time: string; title: string }[] {
  if (!Array.isArray(raw)) return [];

  const chapters: { time: string; title: string }[] = [];

  for (const item of raw) {
    if (typeof item === 'string') {
      const match = item.match(/^\s*(\d{1,2}[:.]\d{2}(?:[:.]\d{2})?)\s*[-–—:|]?\s*(.+)$/);
      if (match) {
        chapters.push({ time: normalizeTimestamp(match[1]), title: match[2].trim() });
      }
      continue;
    }

    if (item && typeof item === 'object') {
      const record = item as Record<string, unknown>;
      const time = normalizeTimestamp(String(record.time ?? record.timestamp ?? record.at ?? ''));
      const title = String(record.title ?? record.name ?? record.label ?? '').trim();
      if (title) chapters.push({ time: time || '00:00', title });
    }
  }

  return chapters.slice(0, 12);
}

export function normalizeTimestamp(value: string): string {
  const match = value.trim().match(/^(\d{1,2})[:.](\d{2})/);
  if (!match) return '';

  const minutes = Number(match[1]);
  const seconds = Math.min(59, Number(match[2]));
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function buildDescriptionText(description: DescriptionResult): string {
  const chapters = description.chapters
    .map((chapter) => `${chapter.time} - ${chapter.title}`)
    .join('\n');

  const bullets = description.bulletPoints.map((point) => `• ${point}`).join('\n');
  const hashtags = description.hashtags.join(' ');

  return `${description.hookLines}

${chapters ? `━━━━━━━━━━━━━━━━━━━━━━━━━━\n⏱️ TIMESTAMPS:\n${chapters}\n` : ''}
━━━━━━━━━━━━━━━━━━━━━━━━━━
📌 WHAT YOU WILL LEARN:
${bullets}

━━━━━━━━━━━━━━━━━━━━━━━━━━
🚀 SUMMARY:
${description.summary}

${RESOURCE_BLOCK}

${description.cta}
${hashtags ? `\n${hashtags}` : ''}`.trim();
}
