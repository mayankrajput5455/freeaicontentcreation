import type { APIRoute } from 'astro';
import { validateUsername } from '../../../lib/auth';
import { getCreatorAccount } from '../../../lib/db';

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

export const GET: APIRoute = async ({ url }) => {
  const rawUsername = url.searchParams.get('username') || '';
  const validation = validateUsername(rawUsername);

  if (!validation.valid) {
    return jsonResponse({
      available: false,
      valid: false,
      username: validation.username,
      error: validation.error,
    });
  }

  try {
    const existing = await getCreatorAccount(validation.username);
    return jsonResponse({
      available: !existing,
      valid: true,
      username: validation.username,
    });
  } catch (err) {
    console.error('Username availability check failed:', err);
    return jsonResponse(
      {
        available: false,
        valid: true,
        username: validation.username,
        error: 'Unable to verify username availability right now.',
      },
      500
    );
  }
};
