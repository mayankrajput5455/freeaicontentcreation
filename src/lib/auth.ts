import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import type { AstroCookies } from 'astro';
import { getServerEnv } from './env';

const SESSION_COOKIE_NAME = 'creator_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30;

function getSessionSecret(): string {
  const explicitSecret = getServerEnv('AUTH_SECRET');
  if (explicitSecret && explicitSecret.length >= 16) {
    return explicitSecret;
  }
  const seed =
    getServerEnv('DATABASE_URL') ||
    'freeaicontentcreator-creator-session-secret-2026';
  return createHash('sha256').update(seed).digest('hex');
}

function normalizeUsername(raw: string): string {
  return String(raw || '').trim().toLowerCase();
}

export function validateCredentials(
  rawUsername: string,
  password: string
): { valid: boolean; username: string; error?: string } {
  const username = normalizeUsername(rawUsername);

  if (!/^[a-z0-9_.-]{3,32}$/.test(username)) {
    return {
      valid: false,
      username,
      error: 'Username must be 3-32 characters (letters, numbers, _, ., -).',
    };
  }

  if (typeof password !== 'string' || password.length < 4 || password.length > 128) {
    return {
      valid: false,
      username,
      error: 'Password must be at least 4 characters long.',
    };
  }

  return { valid: true, username };
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = String(storedHash || '').split(':');
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  if (!salt || !originalHex) return false;

  try {
    const derived = scryptSync(password, salt, 64);
    const original = Buffer.from(originalHex, 'hex');
    if (derived.length !== original.length) return false;
    return timingSafeEqual(derived, original);
  } catch {
    return false;
  }
}

function createSessionToken(username: string): string {
  const payload = {
    u: normalizeUsername(username),
    exp: Date.now() + SESSION_TTL_SECONDS * 1000,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = createHmac('sha256', getSessionSecret())
    .update(payloadB64)
    .digest('base64url');
  return `${payloadB64}.${sig}`;
}

function verifySessionToken(token?: string | null): string | null {
  if (!token || typeof token !== 'string') return null;
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;

  const payloadB64 = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!payloadB64 || !sig) return null;

  try {
    const expectedSig = createHmac('sha256', getSessionSecret())
      .update(payloadB64)
      .digest('base64url');

    const sigBuf = Buffer.from(sig, 'utf8');
    const expectedBuf = Buffer.from(expectedSig, 'utf8');
    if (sigBuf.length !== expectedBuf.length || !timingSafeEqual(sigBuf, expectedBuf)) {
      return null;
    }

    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!parsed || typeof parsed.u !== 'string' || typeof parsed.exp !== 'number') {
      return null;
    }
    if (parsed.exp < Date.now()) {
      return null;
    }
    return normalizeUsername(parsed.u);
  } catch {
    return null;
  }
}

export function getAuthenticatedUsername(cookies: AstroCookies): string | null {
  const token = cookies.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export function setSessionCookie(
  cookies: AstroCookies,
  username: string,
  requestUrl?: URL
): void {
  const token = createSessionToken(username);
  cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
    secure: requestUrl ? requestUrl.protocol === 'https:' : false,
  });
}

export function clearSessionCookie(cookies: AstroCookies): void {
  cookies.delete(SESSION_COOKIE_NAME, { path: '/' });
}
