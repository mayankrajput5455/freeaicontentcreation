import type { APIRoute } from 'astro';
import {
  getPasswordStrengthError,
  hashPassword,
  hashPasswordResetToken,
  setSessionCookie,
} from '../../../lib/auth';
import {
  consumePasswordResetToken,
  invalidatePasswordResetTokens,
  setCreatorEmailVerified,
  updateCreatorPassword,
} from '../../../lib/db';

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

export const POST: APIRoute = async ({ request, cookies, url }) => {
  try {
    const body = await request.json();
    const token = String(body.token || '').trim();
    const newPassword = String(body.newPassword || '');
    const confirmPassword = String(body.confirmPassword || '');

    if (!token) {
      return jsonResponse({ error: 'This password reset link is invalid.' }, 400);
    }

    if (newPassword !== confirmPassword) {
      return jsonResponse({ error: 'Passwords do not match.' }, 400);
    }

    const strengthError = getPasswordStrengthError(newPassword);
    if (strengthError) {
      return jsonResponse({ error: strengthError }, 400);
    }

    const tokenHash = hashPasswordResetToken(token);
    const username = await consumePasswordResetToken(tokenHash);

    if (!username) {
      return jsonResponse(
        { error: 'This password reset link is invalid or has expired. Please request a new one.' },
        400
      );
    }

    const updated = await updateCreatorPassword(username, hashPassword(newPassword));
    if (!updated) {
      return jsonResponse({ error: 'Unable to reset your password. Please try again.' }, 500);
    }

    await invalidatePasswordResetTokens(username);
    // Clicking the reset link proves access to the account email, so the
    // address can also be treated as verified.
    await setCreatorEmailVerified(username);
    setSessionCookie(cookies, username, url);

    return jsonResponse({ success: true, username });
  } catch (err) {
    console.error('Reset password error:', err);
    return jsonResponse({ error: 'Unable to reset your password right now.' }, 500);
  }
};
