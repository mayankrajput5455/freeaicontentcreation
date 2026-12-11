import type { APIRoute } from 'astro';
import {
  generatePasswordResetToken,
  hashPasswordResetToken,
  RESET_TOKEN_TTL_MINUTES,
  validateEmail,
} from '../../../lib/auth';
import { createPasswordResetToken, getCreatorAccountByEmail, hasRecentPasswordResetToken } from '../../../lib/db';
import { getPublicSiteUrl, sendPasswordResetEmail } from '../../../lib/email';

const GENERIC_MESSAGE =
  'If an account exists for that email, we have sent a password reset link. Please check your inbox and spam folder.';

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    const emailValidation = validateEmail(String(body.email || ''));

    if (!emailValidation.valid) {
      return jsonResponse({ error: emailValidation.error }, 400);
    }

    const account = await getCreatorAccountByEmail(emailValidation.email);

    if (account) {
      const recentlySent = await hasRecentPasswordResetToken(account.username, 60);

      if (!recentlySent) {
        const token = generatePasswordResetToken();
        const tokenHash = hashPasswordResetToken(token);
        const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MINUTES * 60 * 1000);

        await createPasswordResetToken(account.username, tokenHash, expiresAt);

        const resetUrl = `${getPublicSiteUrl()}/reset-password?token=${encodeURIComponent(token)}`;

        await sendPasswordResetEmail({
          to: account.email || emailValidation.email,
          username: account.username,
          resetUrl,
        });
      }
    }

    return jsonResponse({ success: true, message: GENERIC_MESSAGE });
  } catch (err) {
    console.error('Forgot password error:', err);
    return jsonResponse(
      { error: 'Unable to process the password reset request right now.' },
      500
    );
  }
};
