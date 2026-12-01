import type { APIRoute } from 'astro';
import { getAuthenticatedUsername } from '../../lib/auth';
import { deleteUserGeneration, getRecentGenerations } from '../../lib/db';

export const GET: APIRoute = async ({ url, cookies }) => {
  try {
    const username = getAuthenticatedUsername(cookies);
    if (!username) {
      return new Response(
        JSON.stringify({
          success: true,
          authenticated: false,
          username: null,
          history: [],
        }),
        {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            'Cache-Control': 'no-store',
          },
        }
      );
    }

    const type = url.searchParams.get('type') || undefined;
    const rawLimit = parseInt(url.searchParams.get('limit') || '12', 10);
    const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(rawLimit, 1), 50) : 12;

    const history = await getRecentGenerations(limit, type, username);

    return new Response(
      JSON.stringify({
        success: true,
        authenticated: true,
        username,
        history,
      }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store',
        },
      }
    );
  } catch (err: any) {
    console.error('API history error:', err);
    return new Response(
      JSON.stringify({
        error: err.message || 'Internal Server Error',
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
};

export const DELETE: APIRoute = async ({ url, cookies }) => {
  try {
    const username = getAuthenticatedUsername(cookies);
    if (!username) {
      return new Response(JSON.stringify({ error: 'Authentication required' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const rawId = url.searchParams.get('id');
    const id = rawId ? parseInt(rawId, 10) : NaN;
    if (!Number.isFinite(id) || id <= 0) {
      return new Response(JSON.stringify({ error: 'Valid history id is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const deleted = await deleteUserGeneration(id, username);
    if (!deleted) {
      return new Response(JSON.stringify({ error: 'History item not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ success: true, deletedId: id }), {
      status: 200,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });
  } catch (err: any) {
    console.error('API history DELETE error:', err);
    return new Response(
      JSON.stringify({ error: err?.message || 'Internal Server Error' }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
};
