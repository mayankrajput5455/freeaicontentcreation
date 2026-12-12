import type { APIRoute } from 'astro';
import {
  normalizeEmail,
  validateEmail,
  validateUsername,
  verifyPassword,
} from '../../../lib/auth';
import {
  getCreatorAccount,
  getCreatorAccountByEmail,
  hasRecentEmailVerificationToken,
} from '../../../lib/db';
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
    const identifier = String(body.username || '').trim();
    const password = String(body.password || '');

    if (!identifier || !password) {
      return jsonResponse(
        { error: 'Enter your name or email and your password, then try again.' },
        400
      );
    }

    const looksLikeEmail = identifier.includes('@');
    let lookupValue = identifier;

    if (looksLikeEmail) {
      const emailValidation = validateEmail(identifier);
      if (!emailValidation.valid) {
        return jsonResponse({ error: emailValidation.error }, 400);
      }
      lookupValue = normalizeEmail(identifier);
    } else {
      const usernameValidation = validateUsername(identifier);
      if (!usernameValidation.valid) {
        return jsonResponse({ error: usernameValidation.error }, 400);
      }
      lookupValue = usernameValidation.username;
    }

    const account = looksLikeEmail
      ? await getCreatorAccountByEmail(lookupValue)
      : await getCreatorAccount(lookupValue);

    if (!account) {
      return jsonResponse(
        { error: 'No account found with that name or email. Check it and try again.' },
        404
      );
    }

    if (!verifyPassword(password, account.password_hash)) {
      return jsonResponse({ error: 'Incorrect password. Please try again.' }, 401);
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
