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

export function normalizeUsername(raw: string): string {
  return String(raw || '').trim().toLowerCase();
}

const USERNAME_PATTERN = /^[a-z0-9_.-]{3,32}$/;
export const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_LENGTH = 128;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const RESET_TOKEN_TTL_MINUTES = 30;
export const EMAIL_VERIFICATION_TTL_MINUTES = 60 * 24;

export interface CredentialValidation {
  valid: boolean;
  username: string;
  error?: string;
}

export interface EmailValidation {
  valid: boolean;
  email: string;
  error?: string;
}

export function normalizeEmail(raw: string): string {
  return String(raw || '').trim().toLowerCase();
}

export function validateEmail(rawEmail: string): EmailValidation {
  const email = normalizeEmail(rawEmail);
  if (!email || email.length > 254 || !EMAIL_PATTERN.test(email)) {
    return { valid: false, email, error: 'Enter a valid email address.' };
  }
  return { valid: true, email };
}

export function generatePasswordResetToken(): string {
  return randomBytes(32).toString('base64url');
}

export function hashPasswordResetToken(token: string): string {
  return createHash('sha256').update(String(token || '')).digest('hex');
}

export function generateEmailVerificationToken(): string {
  return randomBytes(32).toString('base64url');
}

export function hashEmailVerificationToken(token: string): string {
  return createHash('sha256').update(String(token || '')).digest('hex');
}

export function validateUsername(rawUsername: string): CredentialValidation {
  const username = normalizeUsername(rawUsername);

  if (!USERNAME_PATTERN.test(username)) {
    return {
      valid: false,
      username,
      error: 'Username must be 3-32 characters (letters, numbers, _, ., -).',
    };
  }

  return { valid: true, username };
}

/**
 * Returns an error message when the password does not meet the strong
 * password policy used for new accounts, or null when it is strong enough.
 */
export function getPasswordStrengthError(password: string): string | null {
  if (typeof password !== 'string' || password.length === 0) {
    return 'Password is required.';
  }
  if (password.length < PASSWORD_MIN_LENGTH) {
    return `Password must be at least ${PASSWORD_MIN_LENGTH} characters long.`;
  }
  if (password.length > PASSWORD_MAX_LENGTH) {
    return `Password must be ${PASSWORD_MAX_LENGTH} characters or fewer.`;
  }
  if (!/[a-z]/.test(password)) {
    return 'Password must include at least one lowercase letter.';
  }
  if (!/[A-Z]/.test(password)) {
    return 'Password must include at least one uppercase letter.';
  }
  if (!/[0-9]/.test(password)) {
    return 'Password must include at least one number.';
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return 'Password must include at least one special character (e.g. ! @ # $ %).';
  }
  return null;
}

/**
 * Validation for sign-in. Existing accounts created before the stronger
 * password policy must still be able to sign in, so only the basic length
 * bounds are enforced here.
 */
export function validateCredentials(
  rawUsername: string,
  password: string
): CredentialValidation {
  const usernameValidation = validateUsername(rawUsername);
  if (!usernameValidation.valid) {
    return usernameValidation;
  }

  if (
    typeof password !== 'string' ||
    password.length < 4 ||
    password.length > PASSWORD_MAX_LENGTH
  ) {
    return {
      valid: false,
      username: usernameValidation.username,
      error: 'Password must be at least 4 characters long.',
    };
  }

  return { valid: true, username: usernameValidation.username };
}

/**
 * Validation for sign-up, which additionally requires a strong password.
 */
export function validateRegistration(
  rawUsername: string,
  password: string
): CredentialValidation {
  const usernameValidation = validateUsername(rawUsername);
  if (!usernameValidation.valid) {
    return usernameValidation;
  }

  const passwordError = getPasswordStrengthError(password);
  if (passwordError) {
    return { valid: false, username: usernameValidation.username, error: passwordError };
  }

  return { valid: true, username: usernameValidation.username };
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
