import { getSecret } from 'astro:env/server';

export function getServerEnv(key: string): string {
  try {
    const secret = getSecret(key);
    if (secret) return secret;
  } catch {}

  try {
    const metaEnv = (import.meta as any).env;
    if (metaEnv?.[key]) return String(metaEnv[key]);
  } catch {}

  if (typeof process !== 'undefined' && process.env?.[key]) {
    return String(process.env[key]);
  }

  return '';
}
