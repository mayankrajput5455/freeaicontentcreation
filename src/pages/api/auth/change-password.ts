import type { APIRoute } from 'astro';
import {
  getAuthenticatedUsername,
  getPasswordStrengthError,
  hashPassword,
  normalizeEmail,
  validateEmail,
  verifyPassword,
} from '../../../lib/auth';
import {
  getCreatorAccount,
  getCreatorAccountByEmail,
  invalidatePasswordResetTokens,
  updateCreatorEmail,
  updateCreatorPassword,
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

export const POST: APIRoute = async ({ request, cookies }) => {
  try {
    const username = getAuthenticatedUsername(cookies);
    if (!username) {
      return jsonResponse({ error: 'You must be signed in to update your security settings.' }, 401);
    }

    const body = await request.json();
    const currentPassword = String(body.currentPassword || '');
    const newPassword = String(body.newPassword || '');
    const confirmPassword = String(body.confirmPassword || '');
    const requestedEmail = normalizeEmail(String(body.email || ''));

    const account = await getCreatorAccount(username);
    if (!account) {
      return jsonResponse({ error: 'Account not found. Please sign in again.' }, 401);
    }

    if (!verifyPassword(currentPassword, account.password_hash)) {
      return jsonResponse({ error: 'Your current password is incorrect.' }, 400);
    }

    const wantsPasswordChange = newPassword.length > 0 || confirmPassword.length > 0;
    const wantsEmailChange = requestedEmail.length > 0 && requestedEmail !== (account.email || '');

    if (!wantsPasswordChange && !wantsEmailChange) {
      return jsonResponse(
        { error: 'Enter a new password or a new email address to update.' },
        400
      );
    }

    if (wantsPasswordChange) {
      if (newPassword !== confirmPassword) {
        return jsonResponse({ error: 'New passwords do not match.' }, 400);
      }
      if (verifyPassword(newPassword, account.password_hash)) {
        return jsonResponse(
          { error: 'Your new password must be different from your current password.' },
          400
        );
      }
      const strengthError = getPasswordStrengthError(newPassword);
      if (strengthError) {
        return jsonResponse({ error: strengthError }, 400);
      }
    }

    if (requestedEmail.length > 0) {
      const emailValidation = validateEmail(requestedEmail);
      if (!emailValidation.valid) {
        return jsonResponse({ error: emailValidation.error }, 400);
      }
      if (emailValidation.email !== (account.email || '')) {
        const existingEmail = await getCreatorAccountByEmail(emailValidation.email);
        if (existingEmail && existingEmail.username !== username) {
          return jsonResponse(
            { error: 'That email is already used by another account.' },
            409
          );
        }
      }
    }

    let passwordUpdated = false;
    let emailUpdated = false;
    let emailVerificationSent = false;

    if (wantsPasswordChange) {
      const updated = await updateCreatorPassword(username, hashPassword(newPassword));
      if (!updated) {
        return jsonResponse({ error: 'Unable to update your password. Please try again.' }, 500);
      }
      passwordUpdated = true;
      await invalidatePasswordResetTokens(username);
    }

    if (wantsEmailChange) {
      try {
        const updated = await updateCreatorEmail(username, requestedEmail);
        if (!updated) {
          return jsonResponse({ error: 'Unable to update your email. Please try again.' }, 500);
        }
        emailUpdated = true;
      } catch (err: any) {
        if (err?.code === '23505') {
          return jsonResponse(
            { error: 'That email is already used by another account.' },
            409
          );
        }
        throw err;
      }

      try {
        const verification = await issueEmailVerification(username, requestedEmail);
        emailVerificationSent = verification.sent;
      } catch (err) {
        console.error('Failed to send email verification after email change:', err);
      }
    }

    return jsonResponse({
      success: true,
      username,
      passwordUpdated,
      emailUpdated,
      emailVerificationSent,
      email: wantsEmailChange ? requestedEmail : account.email,
    });
  } catch (err) {
    console.error('Change security settings error:', err);
    return jsonResponse({ error: 'Unable to update your security settings right now.' }, 500);
  }
};
