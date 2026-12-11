import type { APIRoute } from 'astro';
import { validateCredentials, verifyPassword } from '../../../lib/auth';
import { getCreatorAccount, hasRecentEmailVerificationToken } from '../../../lib/db';
import { issueEmailVerification } from '../../../lib/verify-email';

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
    const validation = validateCredentials(
      String(body.username || ''),
      String(body.password || '')
    );

    if (!validation.valid) {
      return jsonResponse({ error: 'Invalid username or password.' }, 401);
    }

    const account = await getCreatorAccount(validation.username);
    if (!account || !verifyPassword(String(body.password || ''), account.password_hash)) {
      return jsonResponse({ error: 'Invalid username or password.' }, 401);
    }

    if (!account.email) {
      return jsonResponse(
        {
          error:
            'This account has no email address on file. Add one from Personal History after signing in.',
        },
        400
      );
    }

    if (account.email_verified) {
      return jsonResponse(
        { error: 'This email is already verified. You can sign in now.' },
        400
      );
    }

    const recentlySent = await hasRecentEmailVerificationToken(account.username, 60);
    let sent = true;

    if (!recentlySent) {
      const result = await issueEmailVerification(account.username, account.email);
      sent = result.sent;
    }

    if (!sent) {
      return jsonResponse(
        {
          error:
            'Unable to send the verification email right now. Please try again in a minute or contact support@freeaicontentcreator.com.',
        },
        502
      );
    }

    return jsonResponse({
      success: true,
      email: account.email,
      message: `Verification email sent to ${account.email}. Check your inbox and spam folder.`,
    });
  } catch (err) {
    console.error('Resend verification error:', err);
    return jsonResponse({ error: 'Unable to resend the verification email right now.' }, 500);
  }
};
