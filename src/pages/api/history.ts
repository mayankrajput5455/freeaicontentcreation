import type { APIRoute } from 'astro';
import { getRecentGenerations } from '../../lib/db';

export const GET: APIRoute = async ({ url }) => {
  try {
    const type = url.searchParams.get('type') || undefined;
    const limit = parseInt(url.searchParams.get('limit') || '8', 10);

    const history = await getRecentGenerations(limit, type);

    return new Response(
      JSON.stringify({
        success: true,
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
