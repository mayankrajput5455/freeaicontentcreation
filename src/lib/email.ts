import { getServerEnv } from './env';

const SUPPORT_EMAIL = 'support@freeaicontentcreator.com';
const RESEND_ENDPOINT = 'https://api.resend.com/emails';

export interface PasswordResetEmailResult {
  sent: boolean;
  reason?: 'not_configured' | 'provider_error';
}

function escapeHtml(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function getPublicSiteUrl(): string {
  const configured = getServerEnv('PUBLIC_SITE_URL') || getServerEnv('SITE_URL');
  if (configured) return configured.replace(/\/+$/, '');
  return 'https://freeaicontentcreator.com';
}

interface ResendEmailPayload {
  from: string;
  to: string[];
  reply_to?: string;
  subject: string;
  text: string;
  html: string;
}

async function postResendEmail(
  payload: ResendEmailPayload,
  context: string
): Promise<PasswordResetEmailResult> {
  const apiKey = getServerEnv('RESEND_API_KEY');

  if (!apiKey) {
    console.warn(`[email] RESEND_API_KEY is not configured. Cannot send ${context}.`);
    return { sent: false, reason: 'not_configured' };
  }

  try {
    const response = await fetch(RESEND_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      console.error(`[email] Failed to send ${context}:`, response.status, detail);
      return { sent: false, reason: 'provider_error' };
    }

    return { sent: true };
  } catch (err) {
    console.error(`[email] ${context} request failed:`, err);
    return { sent: false, reason: 'provider_error' };
  }
}

export async function sendPasswordResetEmail(options: {
  to: string;
  username: string;
  resetUrl: string;
}): Promise<PasswordResetEmailResult> {
  const { to, username, resetUrl } = options;

  if (!getServerEnv('RESEND_API_KEY')) {
    console.warn(
      '[email] RESEND_API_KEY is not configured. Password reset link for',
      username,
      '->',
      resetUrl
    );
    return { sent: false, reason: 'not_configured' };
  }

  const safeUsername = escapeHtml(username);
  const safeResetUrl = escapeHtml(resetUrl);

  const text = [
    `Hi @${username},`,
    '',
    'We received a request to reset the password for your Free AI Content Creator account.',
    `Reset your password here (valid for 30 minutes): ${resetUrl}`,
    '',
    'If you did not request this, you can safely ignore this email.',
    '',
    `Need help? Contact ${SUPPORT_EMAIL}.`,
  ].join('\n');

  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#171717;">
      <h2 style="margin:0 0 16px;font-size:20px;">Reset your password</h2>
      <p style="margin:0 0 12px;font-size:14px;line-height:1.6;">Hi <strong>@${safeUsername}</strong>,</p>
      <p style="margin:0 0 20px;font-size:14px;line-height:1.6;">
        We received a request to reset the password for your Free AI Content Creator account.
        Click the button below to choose a new password. This link is valid for 30 minutes.
      </p>
      <p style="margin:0 0 24px;">
        <a href="${safeResetUrl}" style="display:inline-block;background:#171717;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:999px;font-size:14px;font-weight:600;">
          Choose a new password
        </a>
      </p>
      <p style="margin:0 0 8px;font-size:12px;line-height:1.6;color:#666666;">
        If the button does not work, copy and paste this link into your browser:
      </p>
      <p style="margin:0 0 20px;font-size:12px;line-height:1.6;word-break:break-all;">
        <a href="${safeResetUrl}" style="color:#0070f3;">${safeResetUrl}</a>
      </p>
      <p style="margin:0;font-size:12px;line-height:1.6;color:#666666;">
        If you did not request this, you can safely ignore this email.<br />
        Need help? Contact <a href="mailto:${SUPPORT_EMAIL}" style="color:#0070f3;">${SUPPORT_EMAIL}</a>.
      </p>
    </div>
  `;

  return postResendEmail(
    {
      from: `Free AI Content Creator <${SUPPORT_EMAIL}>`,
      to: [to],
      reply_to: SUPPORT_EMAIL,
      subject: 'Reset your Free AI Content Creator password',
      text,
      html,
    },
    'password reset email'
  );
}

export async function sendEmailVerificationEmail(options: {
  to: string;
  username: string;
  verifyUrl: string;
}): Promise<PasswordResetEmailResult> {
  const { to, username, verifyUrl } = options;

  if (!getServerEnv('RESEND_API_KEY')) {
    console.warn(
      '[email] RESEND_API_KEY is not configured. Email verification link for',
      username,
      '->',
      verifyUrl
    );
    return { sent: false, reason: 'not_configured' };
  }

  const safeUsername = escapeHtml(username);
  const safeVerifyUrl = escapeHtml(verifyUrl);

  const text = [
    `Hi @${username},`,
    '',
    'Welcome to Free AI Content Creator! Confirm your email address to activate your account.',
    `Verify your email here (valid for 24 hours): ${verifyUrl}`,
    '',
    'After verifying, sign in with your username and password.',
    '',
    'If you did not create this account, you can safely ignore this email.',
    '',
    `Need help? Contact ${SUPPORT_EMAIL}.`,
  ].join('\n');

  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#171717;">
      <h2 style="margin:0 0 16px;font-size:20px;">Verify your email</h2>
      <p style="margin:0 0 12px;font-size:14px;line-height:1.6;">Hi <strong>@${safeUsername}</strong>,</p>
      <p style="margin:0 0 20px;font-size:14px;line-height:1.6;">
        Welcome to Free AI Content Creator! Confirm your email address to activate your account.
        This link is valid for 24 hours.
      </p>
      <p style="margin:0 0 24px;">
        <a href="${safeVerifyUrl}" style="display:inline-block;background:#171717;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:999px;font-size:14px;font-weight:600;">
          Verify my email
        </a>
      </p>
      <p style="margin:0 0 8px;font-size:12px;line-height:1.6;color:#666666;">
        If the button does not work, copy and paste this link into your browser:
      </p>
      <p style="margin:0 0 20px;font-size:12px;line-height:1.6;word-break:break-all;">
        <a href="${safeVerifyUrl}" style="color:#0070f3;">${safeVerifyUrl}</a>
      </p>
      <p style="margin:0;font-size:12px;line-height:1.6;color:#666666;">
        After verifying, sign in with your username and password.<br />
        If you did not create this account, you can safely ignore this email.<br />
        Need help? Contact <a href="mailto:${SUPPORT_EMAIL}" style="color:#0070f3;">${SUPPORT_EMAIL}</a>.
      </p>
    </div>
  `;

  return postResendEmail(
    {
      from: `Free AI Content Creator <${SUPPORT_EMAIL}>`,
      to: [to],
      reply_to: SUPPORT_EMAIL,
      subject: 'Verify your email for Free AI Content Creator',
      text,
      html,
    },
    'email verification email'
  );
}

export async function sendContactEmail(options: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<PasswordResetEmailResult> {
  const { name, email, subject, message } = options;

  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(email);
  const safeSubject = escapeHtml(subject);
  const safeMessage = escapeHtml(message).replace(/\n/g, '<br />');

  const text = [
    'New contact form submission',
    '',
    `Name: ${name}`,
    `Email: ${email}`,
    `Topic: ${subject}`,
    '',
    message,
  ].join('\n');

  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;margin:0 auto;padding:24px;color:#171717;">
      <h2 style="margin:0 0 16px;font-size:20px;">New contact form submission</h2>
      <p style="margin:0 0 8px;font-size:14px;"><strong>Name:</strong> ${safeName}</p>
      <p style="margin:0 0 8px;font-size:14px;"><strong>Email:</strong> ${safeEmail}</p>
      <p style="margin:0 0 16px;font-size:14px;"><strong>Topic:</strong> ${safeSubject}</p>
      <div style="font-size:14px;line-height:1.7;padding:16px;border-radius:8px;background:#fafafa;border:1px solid #ebebeb;">
        ${safeMessage}
      </div>
      <p style="margin:16px 0 0;font-size:12px;color:#666666;">
        Reply directly to this email to respond to ${safeName}.
      </p>
    </div>
  `;

  return postResendEmail(
    {
      from: `Free AI Content Creator <${SUPPORT_EMAIL}>`,
      to: [SUPPORT_EMAIL],
      reply_to: email,
      subject: `[Contact] ${subject} — ${name}`,
      text,
      html,
    },
    'contact form email'
  );
}
