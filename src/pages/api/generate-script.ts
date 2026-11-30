import type { APIRoute } from 'astro';
import { generateScriptWithAI } from '../../lib/ai-engine';
import { saveGeneration } from '../../lib/db';
import type { VideoFormat } from '../../lib/types';

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    const { format = 'long', topic = '', niche = '', tone = '', customApiKey } = body;

    if (!topic || !topic.trim()) {
      return new Response(JSON.stringify({ error: 'Topic is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const options = {
      topic: topic.trim(),
      niche,
      tone,
      format: format as VideoFormat,
    };

    const { package: result, provider } = await generateScriptWithAI(
      format as VideoFormat,
      options,
      customApiKey
    );

    // Persist into Neon PostgreSQL
    const savedId = await saveGeneration('script', format as VideoFormat, topic, result);

    return new Response(
      JSON.stringify({
        success: true,
        savedId,
        provider,
        package: result,
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } catch (err: any) {
    console.error('API generate-script error:', err);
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
