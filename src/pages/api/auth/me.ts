import type { APIRoute } from 'astro';
import { getAuthenticatedUsername } from '../../../lib/auth';
import { getCreatorAccount } from '../../../lib/db';

export const GET: APIRoute = async ({ cookies }) => {
  const username = getAuthenticatedUsername(cookies);
  let email: string | null = null;

  if (username) {
    try {
      const account = await getCreatorAccount(username);
      email = account?.email || null;
    } catch (err) {
      console.error('Failed to load account email:', err);
    }
  }

  return new Response(
    JSON.stringify({
      authenticated: Boolean(username),
      username,
      email,
    }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      },
    }
  );
};
