<div align="center">
  <img src="./public/favicon.svg" alt="Free AI Content Creator Logo" width="64" height="64" />
  <h1>Free AI Content Creator</h1>
  <p>
    <strong>A full-stack AI YouTube production &amp; optimization suite built with Astro, Tailwind CSS v4, Google Gemini, Mistral AI, and Neon PostgreSQL.</strong>
  </p>
  <p>
    <a href="https://freeaicontentcreator.com">Live Site</a> •
    <a href="https://github.com/mayankrajput5455/freeaicontentcreation">GitHub</a> •
    <a href="#features">Features</a> •
    <a href="#tech-stack">Tech Stack</a> •
    <a href="#getting-started">Getting Started</a> •
    <a href="#api-endpoints">API Endpoints</a> •
    <a href="#deployment">Deployment</a>
  </p>
</div>

---

## Overview

**Free AI Content Creator** (`freeaicontentcreator.com`) helps YouTube creators turn a raw video idea into retention-engineered scripts, CTR-scored titles, SEO descriptions with `00:00` timestamp chapters, and 1280&times;720 thumbnails—complete with dark-first studio lighting, personal creator accounts, and per-user cloud history persisted in Neon PostgreSQL.

---

## Features

| Area / Route | Description |
| :--- | :--- |
| **Creator Accounts & Personal History** | Compact **Sign In / Sign Up** popup modal (`AccountModal.astro`) powered by `scrypt` password hashing, HMAC-SHA256 signed `HttpOnly` session cookies (`creator_session`), and per-username history (`creator_accounts` &amp; `generations.username`) with filtering, expandable previews, copy, and delete. Usernames and emails are unique (database constraints + live `/api/auth/check-username` availability check), sign-ups require a matching password confirmation and a strong password (8+ characters with uppercase, lowercase, a number, and a symbol), and new accounts must verify their email before signing in: sign-up emails a 24-hour verification link through `support@freeaicontentcreator.com` (Resend API), the link redirects to the sign-in modal, and the Sign In screen can resend it. Signed-in creators can change their password or account email from the Personal History view (changing the email sends a new verification link). Forgot-password sends a one-time, 30-minute reset link through `support@freeaicontentcreator.com`; after choosing a new password the creator is signed in automatically. |
| **Protected Studios & Conditional Navbar** | Signed-out visitors see informational navigation (`About Us`, `Contact Us`, `Privacy Policy`, `Terms & Conditions`), **GitHub**, **Sign In**, and **Start Creating** (which opens directly on **Sign Up**). Server middleware (`src/middleware.ts`) redirects unauthenticated requests to `/scripts`, `/titles`, `/descriptions`, or `/thumbnails` (and `/login`) to the unified popup (`/?auth=...&next=...`). After signing in, creators land on the **Home** page with all four studios unlocked, and the guest-only **Start Creating** button is hidden. |
| **Script Studio** (`/scripts`) | Scene-by-scene script generation in **English**, **Hinglish**, or **Hindi** for **16:9 Long-Form** videos and **9:16 YouTube Shorts** with hooks, narration, visual directions, and teleprompter export. |
| **Title & CTR Studio** (`/titles`) | Generates mobile-safe titles (`<60` characters) with CTR potential scoring (`0-100`) and live desktop/mobile feed previews. |
| **Description Studio** (`/descriptions`) | Creates search-optimized descriptions with sticky hook lines, automated `00:00` timestamp chapters, bullet takeaways, hashtags, and personal description history. |
| **Thumbnail Studio** (`/thumbnails`) | Interactive 1280&times;720 HTML5 Canvas compositor revealed on **Generate Thumbnail** with aligned preview/editor dimensions, AI concept/scene prompts, subject upload &amp; background removal (`@imgly/background-removal`), neon rim lighting, badges, and PNG export. |
| **Dark-First Theme & Scrollable Spotlight UI** | Defaults to **Dark Mode** (`site_theme` in `localStorage`) with matching studio spotlight backgrounds (`/assets/4685-dark.png` &amp; `/assets/4685.jpg`) that scroll naturally with top lamp clearance across all pages. |
| **Company & Error Pages** | Includes `/about`, `/contact`, `/privacy-policy`, `/terms`, plus custom SSR `/404` and `/500` error pages. The contact form posts to `/api/contact` and is emailed straight to `support@freeaicontentcreator.com` through Resend (no `mailto:` redirect), with server-side validation and a honeypot spam guard. |

---

## Tech Stack

- **Framework:** [Astro](https://astro.build) (`output: 'server'` with `@astrojs/node` standalone adapter &amp; middleware)
- **Styling:** [Tailwind CSS v4](https://tailwindcss.com) (`@tailwindcss/vite`)
- **AI Providers:** Google Gemini &amp; Mistral AI (with automatic routing/fallback in `src/lib/ai-engine.ts`)
- **Canvas & Image Processing:** HTML5 Canvas + `@imgly/background-removal`
- **Auth & Sessions:** Node `node:crypto` (`scryptSync` + HMAC-SHA256 signed cookies)
- **Database:** [Neon Serverless PostgreSQL](https://neon.tech) (`@neondatabase/serverless`) with automatic schema initialization in `src/lib/db.ts`
- **Runtime:** Node.js `>=22.23.4`

---

## Getting Started

### 1. Prerequisites

- **Node.js** `>=22.23.4`
- **npm** (or compatible package manager)
- API keys for **Google Gemini** and/or **Mistral AI**, a **Neon PostgreSQL** connection string (`DATABASE_URL`), and optionally a **Resend** key (`RESEND_API_KEY`) for password reset emails.

### 2. Installation

```bash
git clone https://github.com/mayankrajput5455/freeaicontentcreation.git
cd freeaicontentcreation
npm install
```

### 3. Environment Variables

Create a `.env` file in the project root:

```env
GEMINI_API_KEY=your_gemini_api_key
MISTRAL_API_KEY=your_mistral_api_key
DATABASE_URL=postgresql://user:password@host/dbname?sslmode=require
AUTH_SECRET=your_random_session_signing_secret
RESEND_API_KEY=your_resend_api_key
PUBLIC_SITE_URL=https://freeaicontentcreator.com
```

> **Email setup:** email verification, password reset, and contact-form emails are sent through the Resend API with the sender `support@freeaicontentcreator.com`. Verify that domain in your Resend account and set `RESEND_API_KEY`. If the key is missing, verification/reset links are only logged to the server console (useful for local development) and the contact form reports that it is temporarily unavailable. `PUBLIC_SITE_URL` is used to build email links and defaults to `https://freeaicontentcreator.com`.

> **Note:** Never commit `.env` or API/database credentials to version control.

### 4. Run Locally

```bash
npm run dev
```

The development server starts on `http://localhost:4321` by default.

---

## Available Scripts

| Command | Action |
| :--- | :--- |
| `npm run dev` | Starts the Astro development server |
| `npm run build` | Builds the production SSR bundle into `dist/` |
| `npm run preview` | Previews the production build locally |
| `npm run astro -- ...` | Runs Astro CLI commands (e.g., `astro check`) |

---

## API Endpoints

| Endpoint | Methods | Purpose |
| :--- | :--- | :--- |
| `/api/auth/login` | `POST` | Authenticates (`mode: "login"`) or registers (`mode: "register"`) a creator account. Sign-in sets the signed `HttpOnly` session cookie; registration creates an unverified account and sends an email verification link instead of signing the creator in |
| `/api/auth/logout` | `POST` | Clears the creator session cookie |
| `/api/auth/me` | `GET` | Returns current authentication status, `@username`, and account email |
| `/api/auth/check-username` | `GET` | Checks whether a username is still available during sign-up |
| `/api/auth/resend-verification` | `POST` | Re-sends the email verification link (requires username and password) |
| `/api/auth/change-password` | `POST` | Updates the signed-in creator's password and/or account email; email changes trigger a new verification link |
| `/api/auth/forgot-password` | `POST` | Sends a one-time password reset link to the account email |
| `/api/auth/reset-password` | `POST` | Consumes a reset token, updates the password, marks the email verified, and signs the creator in |
| `/api/contact` | `POST` | Validates and emails the public contact form to `support@freeaicontentcreator.com` |
| `/api/history` | `GET`, `DELETE` | Reads (`GET`) or deletes (`DELETE ?id=`) personal saved generations scoped to the authenticated username in Neon PostgreSQL |
| `/api/generate-script` | `POST` | Generates structured long-form or Shorts scripts (English, Hinglish, Hindi) and saves to the user's history |
| `/api/generate-metadata` | `POST` | Generates CTR-scored titles, SEO descriptions, `00:00` chapters, and tags, saving to personal history |
| `/api/generate-thumbnail` | `POST` | Generates AI thumbnail concepts/prompts/themes and saves to personal history |

---

## Project Structure

```text
├── public/                     # Static assets, spotlight images (4685.jpg / 4685-dark.png), favicons, manifest, robots.txt, sitemap.xml
├── src/
│   ├── components/             # Navbar, AccountModal, Footer, Hero, ScriptPackageGenerator, RecentHistory, FAQ, Showcase
│   ├── layouts/                # Layout.astro (base SSR shell, spotlight backdrop, SEO/JSON-LD, global AccountModal) & InfoPageLayout.astro
│   ├── lib/                    # ai-engine.ts, auth.ts, db.ts, gemini.ts, mistral.ts, types.ts
│   ├── pages/                  # index, scripts, titles, descriptions, thumbnails, login redirect, info & error pages, api/*
│   ├── styles/                 # global.css (Tailwind v4 & light/dark theme tokens)
│   └── middleware.ts           # Protects studio routes (/scripts, /titles, /descriptions, /thumbnails) and redirects guests to popup auth
├── astro.config.mjs            # Astro SSR config with @astrojs/node & Tailwind Vite plugin
└── package.json
```

---

## Deployment

This project uses Astro's Cloudflare adapter and deploys as a Cloudflare Worker. A local build does not publish changes:

```bash
npm run build
```

To build and publish the Worker, authenticate Wrangler with the Cloudflare account that manages the site, then run:

```bash
npx wrangler login
npm run deploy
```

Configure the required application secrets and variables (`GEMINI_API_KEY`, `MISTRAL_API_KEY`, `DATABASE_URL`, `AUTH_SECRET`, `RESEND_API_KEY`, and `PUBLIC_SITE_URL`) in the Cloudflare Worker settings or with Wrangler before deploying. Confirm the Worker is connected to the `freeaicontentcreator.com` custom domain in Cloudflare.

---

## License

All rights reserved &copy; 2026 Free AI Content Creator (`freeaicontentcreator.com`).
