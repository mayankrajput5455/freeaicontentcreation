import type { APIRoute } from 'astro';
import { validateEmail } from '../../lib/auth';
import { sendContactEmail } from '../../lib/email';

const ALLOWED_SUBJECTS = new Set([
  'General Inquiry',
  'Feature Request',
  'Bug Report',
  'Privacy & Legal',
]);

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
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim();
    const subject = String(body.subject || 'General Inquiry').trim();
    const message = String(body.message || '').trim();
    const website = String(body.website || '').trim();

    // Honeypot: real visitors never fill this hidden field.
    if (website) {
      return jsonResponse({ success: true });
    }

    if (name.length < 2 || name.length > 100) {
      return jsonResponse({ error: 'Please enter your name (2-100 characters).' }, 400);
    }

    const emailValidation = validateEmail(email);
    if (!emailValidation.valid) {
      return jsonResponse({ error: emailValidation.error }, 400);
    }

    if (!ALLOWED_SUBJECTS.has(subject)) {
      return jsonResponse({ error: 'Please choose a valid topic.' }, 400);
    }

    if (message.length < 10) {
      return jsonResponse({ error: 'Please write a message of at least 10 characters.' }, 400);
    }

    if (message.length > 5000) {
      return jsonResponse({ error: 'Your message is too long (maximum 5000 characters).' }, 400);
    }

    const result = await sendContactEmail({
      name,
      email: emailValidation.email,
      subject,
      message,
    });

    if (!result.sent) {
      if (result.reason === 'not_configured') {
        return jsonResponse(
          {
            error:
              'The contact form is temporarily unavailable. Please email support@freeaicontentcreator.com directly.',
          },
          503
        );
      }
      return jsonResponse(
        {
          error:
            'Unable to send your message right now. Please try again or email support@freeaicontentcreator.com directly.',
        },
        502
      );
    }

    return jsonResponse({ success: true });
  } catch (err) {
    console.error('Contact form error:', err);
    return jsonResponse({ error: 'Unable to send your message right now.' }, 500);
  }
};
