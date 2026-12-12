import type { APIRoute } from 'astro';
import { getAuthenticatedUsername } from '../../lib/auth';
import { generateThumbnailWithAI } from '../../lib/ai-engine';
import { saveGeneration } from '../../lib/db';

export const POST: APIRoute = async ({ request, cookies }) => {
  try {
    const body = await request.json();
    const {
      topic = '',
      niche = 'Tech & AI',
      archetype = 'mrbeast',
      sceneSubject = '',
      emotion = 'shocked',
      style = 'Cinematic Neon 3D',
      hasSubject = false,
      hookElements = ['arrow', 'rim-glow'],
      customApiKey,
    } = body;

    if (!topic || !topic.trim()) {
      return new Response(JSON.stringify({ error: 'Topic is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const { data: completeResult, provider } = await generateThumbnailWithAI(
      {
        topic: topic.trim(),
        niche,
        archetype,
        sceneSubject,
        emotion,
        style,
        hasSubject,
        hookElements,
      },
      typeof customApiKey === 'string' ? customApiKey : undefined,
      request.signal
    );

    const username = getAuthenticatedUsername(cookies);
    const savedId = await saveGeneration('thumbnail', 'long', topic, completeResult, username);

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
