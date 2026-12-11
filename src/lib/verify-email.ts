import {
  EMAIL_VERIFICATION_TTL_MINUTES,
  generateEmailVerificationToken,
  hashEmailVerificationToken,
} from './auth';
import { createEmailVerificationToken, invalidateEmailVerificationTokens } from './db';
import { getPublicSiteUrl, sendEmailVerificationEmail } from './email';

/**
 * Creates a fresh one-time verification token for the account and emails the
 * verification link to the given address. Older links are invalidated.
 */
export async function issueEmailVerification(
  username: string,
  email: string
): Promise<{ sent: boolean; verifyUrl: string }> {
  const token = generateEmailVerificationToken();
  const tokenHash = hashEmailVerificationToken(token);
  const expiresAt = new Date(Date.now() + EMAIL_VERIFICATION_TTL_MINUTES * 60 * 1000);

  await createEmailVerificationToken(username, email, tokenHash, expiresAt);

  const verifyUrl = `${getPublicSiteUrl()}/verify-email?token=${encodeURIComponent(token)}`;

  const result = await sendEmailVerificationEmail({
    to: email,
    username,
    verifyUrl,
  });

  if (!result.sent) {
    // The link was never delivered, so retire the token to allow an immediate
    // retry instead of letting the resend throttle suppress a new attempt.
    await invalidateEmailVerificationTokens(username);
    console.warn(
      '[verify-email] Could not deliver the verification email for',
      username,
      '- link:',
      verifyUrl
    );
  }

  return { sent: result.sent, verifyUrl };
}
