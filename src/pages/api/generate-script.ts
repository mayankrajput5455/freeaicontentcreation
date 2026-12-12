import type { APIRoute } from 'astro';
import { getAuthenticatedUsername } from '../../lib/auth';
import { generateScriptWithAI } from '../../lib/ai-engine';
import { saveGeneration } from '../../lib/db';
import type { GenerationOptions, VideoFormat } from '../../lib/types';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });

export const POST: APIRoute = async ({ request, cookies }) => {
  try {
    let body: any;
    try {
      body = await request.json();
    } catch {
      return json({ error: 'Invalid JSON body' }, 400);
    }

    const topic = typeof body?.topic === 'string' ? body.topic.trim().slice(0, 300) : '';
    if (!topic) {
      return json({ error: 'Topic is required' }, 400);
    }

    const format: VideoFormat = body?.format === 'shorts' ? 'shorts' : 'long';
    const language =
      typeof body?.language === 'string' && body.language.trim()
        ? body.language.trim().slice(0, 40)
        : 'English';

    const options: GenerationOptions = {
      topic,
      niche: typeof body?.niche === 'string' ? body.niche.slice(0, 80) : '',
      tone: typeof body?.tone === 'string' ? body.tone.slice(0, 80) : '',
      language,
      format,
    };

    const { package: result, provider } = await generateScriptWithAI(
      format,
      options,
      typeof body?.customApiKey === 'string' ? body.customApiKey : undefined,
      request.signal
    );

    const username = getAuthenticatedUsername(cookies);
    const savedId = await saveGeneration('script', format, topic, result, username);

    return json({
      success: true,
      savedId,
      provider,
      package: result,
    });
  } catch (err: any) {
    if (request.signal?.aborted) {
      return json({ error: 'Request cancelled' }, 499);
    }
    console.error('API generate-script error:', err);
    return json({ error: err?.message || 'Internal Server Error' }, 500);
  }
};
