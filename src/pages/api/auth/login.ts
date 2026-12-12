import type { APIRoute } from 'astro';
import {
  hashPassword,
  normalizeEmail,
  setSessionCookie,
  validateEmail,
  validateRegistration,
  validateUsername,
  verifyPassword,
} from '../../../lib/auth';
import {
  createCreatorAccount,
  getCreatorAccount,
  getCreatorAccountByEmail,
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

export const POST: APIRoute = async ({ request, cookies, url }) => {
  try {
    const body = await request.json();
    const {
      username: rawUsername = '',
      password = '',
      confirmPassword = '',
      email: rawEmail = '',
      mode = 'login',
    } = body;

    if (mode !== 'register') {
      const identifier = String(rawUsername || '').trim();
      const looksLikeEmail = identifier.includes('@');

      if (!identifier) {
        return jsonResponse(
          { error: 'Enter your name or email, then try again.' },
          400
        );
      }

      if (typeof password !== 'string' || password.length === 0) {
        return jsonResponse({ error: 'Enter your password, then try again.' }, 400);
      }

      if (password.length > 128) {
        return jsonResponse(
          { error: 'Incorrect password. Please try again.', field: 'password' },
          401
        );
      }

      let lookupValue = identifier;
      if (looksLikeEmail) {
        const emailValidation = validateEmail(identifier);
        if (!emailValidation.valid) {
          return jsonResponse(
            {
              error:
                'That does not look like a valid email address. Check it and try again.',
              field: 'username',
            },
            400
          );
        }
        lookupValue = normalizeEmail(identifier);
      } else {
        const usernameValidation = validateUsername(identifier);
        if (!usernameValidation.valid) {
          return jsonResponse(
            {
              error:
                'Names can use 3-32 letters, numbers, underscores, dots, or hyphens.',
              field: 'username',
            },
            400
          );
        }
        lookupValue = usernameValidation.username;
      }

      const account = looksLikeEmail
        ? await getCreatorAccountByEmail(lookupValue)
        : await getCreatorAccount(lookupValue);

      if (!account) {
        return jsonResponse(
          {
            error: looksLikeEmail
              ? 'No account found with that email. Check the address or sign up.'
              : 'No account found with that name. Check the spelling or sign up.',
            field: 'username',
          },
          404
        );
      }

      if (!verifyPassword(password, account.password_hash)) {
        return jsonResponse(
          { error: 'Incorrect password. Please try again.', field: 'password' },
          401
        );
      }

      if (account.email && !account.email_verified) {
        return jsonResponse(
          {
            error:
              'Please verify your email address before signing in. Check your inbox for the verification link.',
            needsVerification: true,
            username: account.username,
            email: account.email,
          },
          403
        );
      }

      setSessionCookie(cookies, account.username, url);
      return jsonResponse({ success: true, username: account.username });
    }

    const validation = validateRegistration(rawUsername, password);
    if (!validation.valid) {
      return jsonResponse({ error: validation.error }, 400);
    }

    if (password !== confirmPassword) {
      return jsonResponse({ error: 'Passwords do not match.' }, 400);
    }

    const emailValidation = validateEmail(rawEmail);
    if (!emailValidation.valid) {
      return jsonResponse({ error: emailValidation.error }, 400);
    }

    const username = validation.username;
    const email = emailValidation.email;

    const existing = await getCreatorAccount(username);
    if (existing) {
      return jsonResponse(
        { error: 'That username is already registered. Switch to Sign In to log in.' },
        409
      );
    }

    const existingEmail = await getCreatorAccountByEmail(email);
    if (existingEmail) {
      return jsonResponse(
        {
          error:
            'That email is already registered. Sign in or use a different email address.',
        },
        409
      );
    }

    const passwordHash = hashPassword(password);
    try {
      await createCreatorAccount(username, passwordHash, email);
    } catch (err: any) {
      if (err?.code === '23505') {
        const constraint = String(err?.constraint || '');
        const isEmail = constraint.includes('email');
        return jsonResponse(
          {
            error: isEmail
              ? 'That email is already registered. Sign in or use a different email address.'
              : 'That username is already registered. Switch to Sign In to log in.',
          },
          409
        );
      }
      throw err;
    }

    let verification;
    try {
      verification = await issueEmailVerification(username, email);
    } catch (err) {
      console.error('Failed to issue email verification:', err);
      verification = { sent: false, verifyUrl: '' };
    }

    const message = verification.sent
      ? `Account created! We sent a verification link to ${email}. Open it to verify your email, then sign in.`
      : `Account created, but we could not send the verification email to ${email}. On the Sign In screen, use "Resend verification email" to try again.`;

    return jsonResponse(
      {
        success: true,
        username,
        created: true,
        requiresVerification: true,
        emailSent: verification.sent,
        message,
      },
      201
    );
  } catch (err: any) {
    console.error('Auth login error:', err);
    return jsonResponse({ error: err?.message || 'Authentication failed' }, 500);
  }
};
