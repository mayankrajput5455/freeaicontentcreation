import type { APIRoute } from 'astro';
import { getAuthenticatedUsername } from '../../lib/auth';
import { generateScriptWithAI } from '../../lib/ai-engine';
import { saveGeneration } from '../../lib/db';
import type { VideoFormat } from '../../lib/types';

export const POST: APIRoute = async ({ request, cookies }) => {
  try {
    const body = await request.json();
    const { format = 'long', topic = '', niche = '', tone = '', language = 'English', customApiKey } = body;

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
      language,
      format: format as VideoFormat,
    };

    const { package: result, provider } = await generateScriptWithAI(
      format as VideoFormat,
      options,
      customApiKey
    );

    const username = getAuthenticatedUsername(cookies);
    const savedId = await saveGeneration('script', format as VideoFormat, topic, result, username);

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
