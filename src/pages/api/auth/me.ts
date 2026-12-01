import type { APIRoute } from 'astro';
import { getAuthenticatedUsername } from '../../../lib/auth';

export const GET: APIRoute = async ({ cookies }) => {
  const username = getAuthenticatedUsername(cookies);
  return new Response(
    JSON.stringify({
      authenticated: Boolean(username),
      username,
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
