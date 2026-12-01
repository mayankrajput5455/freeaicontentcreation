import type { APIRoute } from 'astro';
import {
  hashPassword,
  setSessionCookie,
  validateCredentials,
  verifyPassword,
} from '../../../lib/auth';
import { createCreatorAccount, getCreatorAccount } from '../../../lib/db';

export const POST: APIRoute = async ({ request, cookies, url }) => {
  try {
    const body = await request.json();
    const { username: rawUsername = '', password = '', mode = 'login' } = body;

    const validation = validateCredentials(rawUsername, password);
    if (!validation.valid) {
      return new Response(JSON.stringify({ error: validation.error }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const username = validation.username;

    if (mode === 'register') {
      const existing = await getCreatorAccount(username);
      if (existing) {
        return new Response(
          JSON.stringify({
            error: 'That username is already registered. Switch to Sign In to log in.',
          }),
          {
            status: 409,
            headers: { 'Content-Type': 'application/json' },
          }
        );
      }

      const passwordHash = hashPassword(password);
      try {
        await createCreatorAccount(username, passwordHash);
      } catch (err: any) {
        if (err?.code === '23505') {
          return new Response(
            JSON.stringify({
              error: 'That username is already registered. Switch to Sign In to log in.',
            }),
            {
              status: 409,
              headers: { 'Content-Type': 'application/json' },
            }
          );
        }
        throw err;
      }

      setSessionCookie(cookies, username, url);
      return new Response(
        JSON.stringify({
          success: true,
          username,
          created: true,
        }),
        {
          status: 201,
          headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
        }
      );
    }

    const account = await getCreatorAccount(username);
    if (!account || !verifyPassword(password, account.password_hash)) {
      return new Response(
        JSON.stringify({
          error: 'Invalid username or password.',
        }),
        {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    setSessionCookie(cookies, account.username, url);
    return new Response(
      JSON.stringify({
        success: true,
        username: account.username,
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
      }
    );
  } catch (err: any) {
    console.error('Auth login error:', err);
    return new Response(
      JSON.stringify({
        error: err?.message || 'Authentication failed',
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
};
