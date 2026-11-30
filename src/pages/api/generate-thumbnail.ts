import type { APIRoute } from 'astro';
import { generateThumbnailWithAI } from '../../lib/ai-engine';
import { saveGeneration } from '../../lib/db';

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    const {
      topic = '',
      niche = 'Tech & AI',
      style = 'Cinematic Neon 3D',
      hasSubject = false,
      customApiKey,
    } = body;

    if (!topic || !topic.trim()) {
      return new Response(JSON.stringify({ error: 'Topic is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const { data: completeResult, provider } = await generateThumbnailWithAI(
      topic.trim(),
      niche,
      style,
      hasSubject,
      customApiKey
    );

    // Save to Neon PostgreSQL
    const savedId = await saveGeneration('thumbnail', 'long', topic, completeResult);

    return new Response(
      JSON.stringify({
        success: true,
        savedId,
        provider,
        data: completeResult,
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } catch (err: any) {
    console.error('API generate-thumbnail error:', err);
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
