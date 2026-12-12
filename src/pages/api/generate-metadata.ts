import type { APIRoute } from 'astro';
import { getAuthenticatedUsername } from '../../lib/auth';
import { generateMetadataWithAI } from '../../lib/ai-engine';
import { saveGeneration } from '../../lib/db';

export const POST: APIRoute = async ({ request, cookies }) => {
  try {
    const body = await request.json();
    const { topic = '', niche = '', tone = '', keywords = '', type = 'all-in-one', customApiKey } = body;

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
      keywords,
      language: typeof body.language === 'string' && body.language.trim() ? body.language.trim() : 'English',
    };

    const { data: result, provider } = await generateMetadataWithAI(
      options,
      typeof customApiKey === 'string' ? customApiKey : undefined,
      request.signal
    );

    const username = getAuthenticatedUsername(cookies);
    const savedId = await saveGeneration(
      type as 'script' | 'title' | 'description' | 'thumbnail' | 'all-in-one',
      'long',
      topic,
      result,
      username
    );

    return new Response(
      JSON.stringify({
        success: true,
        savedId,
        provider,
        data: result,
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } catch (err: any) {
    console.error('API generate-metadata error:', err);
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
