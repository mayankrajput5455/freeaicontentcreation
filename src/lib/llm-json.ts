/**
 * Helpers for getting usable JSON out of LLM responses.
 *
 * Even with `responseMimeType: application/json` models occasionally wrap the
 * payload in markdown fences, prepend a sentence, emit trailing commas, embed
 * raw newlines inside strings or truncate the output. A single `JSON.parse`
 * failure used to throw away a perfectly good script, so parsing here is
 * deliberately forgiving: we extract the JSON body, repair common mistakes and
 * only give up when there really is nothing parseable.
 */

function stripCodeFences(input: string): string {
  const fenced = input.match(/```[a-zA-Z0-9_-]*\s*([\s\S]*?)```/);
  if (fenced && fenced[1] && /[{[][\s\S]*[}\]]/.test(fenced[1])) {
    return fenced[1].trim();
  }
  return input.replace(/```[a-zA-Z0-9_-]*/g, '').replace(/```/g, '').trim();
}

function extractBalanced(input: string, open: '{' | '['): string[] {
  const close = open === '{' ? '}' : ']';
  const chunks: string[] = [];
  let start = -1;
  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];

    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }

    if (ch === '"') {
      inString = true;
      continue;
    }

    if (ch === open) {
      if (depth === 0) start = i;
      depth++;
    } else if (ch === close) {
      if (depth > 0) {
        depth--;
        if (depth === 0 && start >= 0) {
          chunks.push(input.slice(start, i + 1));
          start = -1;
        }
      }
    }
  }

  return chunks;
}

function escapeRawControlChars(input: string): string {
  let out = '';
  let inString = false;
  let escaped = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];

    if (inString) {
      if (escaped) {
        escaped = false;
        out += ch;
        continue;
      }
      if (ch === '\\') {
        escaped = true;
        out += ch;
        continue;
      }
      if (ch === '"') {
        inString = false;
        out += ch;
        continue;
      }
      if (ch === '\n') {
        out += '\\n';
        continue;
      }
      if (ch === '\r') {
        out += '\\r';
        continue;
      }
      if (ch === '\t') {
        out += '\\t';
        continue;
      }
      if (ch < ' ') {
        out += ' ';
        continue;
      }
      out += ch;
      continue;
    }

    if (ch === '"') inString = true;
    out += ch;
  }

  return out;
}

export function repairJson(input: string): string {
  let text = input
    .replace(/^\uFEFF/, '')
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/\u00A0/g, ' ')
    // Strip JavaScript-style comments that some models still emit.
    .replace(/^\s*\/\/.*$/gm, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    // Trailing commas before a closing brace/bracket.
    .replace(/,\s*([}\]])/g, '$1')
    // Stray control characters.
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ' ');

  text = escapeRawControlChars(text);
  return text;
}

/**
 * Parse an LLM response into JSON. Accepts strings, already-parsed objects and
 * `{ text: string }` style wrappers.
 */
export function parseLooseJson<T = any>(raw: unknown): T {
  if (raw && typeof raw === 'object') {
    const wrapped = raw as Record<string, unknown>;
    if (typeof wrapped.text === 'string') return parseLooseJson<T>(wrapped.text);
    return raw as T;
  }

  if (typeof raw !== 'string' || !raw.trim()) {
    throw new Error('The AI returned an empty response');
  }

  const cleaned = stripCodeFences(raw.trim());
  const candidates = new Set<string>([cleaned]);

  for (const chunk of extractBalanced(cleaned, '{')) candidates.add(chunk);
  for (const chunk of extractBalanced(cleaned, '[')) candidates.add(chunk);

  let lastError: unknown = null;

  for (const candidate of candidates) {
    for (const attempt of [candidate, repairJson(candidate)]) {
      try {
        return JSON.parse(attempt) as T;
      } catch (err) {
        lastError = err;
      }
    }
  }

  const detail = lastError instanceof Error ? lastError.message : 'unknown parse error';
  throw new Error(`The AI returned malformed JSON (${detail})`);
}

export function asText(value: unknown): string {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return '';
}

export function asNumber(value: unknown, fallback: number): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = Number.parseFloat(value.replace(/[^0-9.-]/g, ''));
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

export function asArray(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string' && value.trim()) {
    return value
      .split(/\r?\n|•/)
      .map((line) => line.trim())
      .filter(Boolean);
  }
  return [];
}

export function firstText(source: unknown, keys: string[]): string {
  if (!source || typeof source !== 'object') return '';
  const record = source as Record<string, unknown>;
  for (const key of keys) {
    const text = asText(record[key]);
    if (text) return text;
  }
  return '';
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Trim a title without cutting a word in half. */
export function clampTitle(title: string, maxLength = 60): string {
  const clean = title.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLength) return clean;

  const sliced = clean.slice(0, maxLength + 1);
  const lastSpace = sliced.lastIndexOf(' ');
  const candidate = (lastSpace > 20 ? sliced.slice(0, lastSpace) : clean.slice(0, maxLength)).trim();
  return candidate.replace(/[\s,;:\-–—]+$/, '');
}

export function titleCase(input: string): string {
  const smallWords = new Set([
    'a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'from', 'in', 'into', 'of', 'on', 'or', 'the', 'to', 'vs', 'with',
  ]);

  return input
    .split(/\s+/)
    .filter(Boolean)
    .map((word, index) => {
      const lower = word.toLowerCase();
      if (index > 0 && smallWords.has(lower)) return lower;
      if (/^[A-Z0-9]{2,}$/.test(word)) return word;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(' ');
}
