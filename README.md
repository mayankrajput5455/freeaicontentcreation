<div align="center">
  <img src="./public/favicon.svg" alt="Free AI Content Creation Logo" width="64" height="64" />
  <h1>Free AI Content Creation</h1>
  <p>
    <strong>A full-stack AI YouTube production &amp; optimization suite built with Astro, Tailwind CSS v4, Google Gemini, Mistral AI, and Neon PostgreSQL.</strong>
  </p>
  <p>
    <a href="https://freeaicontentcreation.com">Live Site</a> •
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

**Free AI Content Creation** (`freeaicontentcreation.com`) helps YouTube creators turn a raw video idea into retention-engineered scripts, CTR-scored titles, SEO descriptions with `00:00` timestamp chapters, and 1280&times;720 thumbnails—complete with dark-first studio lighting, personal creator accounts, and per-user cloud history persisted in Neon PostgreSQL.

---

## Features

| Area / Route | Description |
| :--- | :--- |
| **Creator Accounts & Personal History** | Compact **Sign In / Sign Up** popup modal (`AccountModal.astro`) powered by `scrypt` password hashing, HMAC-SHA256 signed `HttpOnly` session cookies (`creator_session`), and per-username history (`creator_accounts` &amp; `generations.username`) with filtering, expandable previews, copy, and delete. |
| **Protected Studios & Conditional Navbar** | Signed-out visitors see informational navigation (`About Us`, `Contact Us`, `Privacy Policy`, `Terms & Conditions`), **GitHub**, **Sign In**, and **Start Creating** (which opens directly on **Sign Up**). Server middleware (`src/middleware.ts`) redirects unauthenticated requests to `/scripts`, `/titles`, `/descriptions`, or `/thumbnails` (and `/login`) to the unified popup (`/?auth=...&next=...`). Signed-in creators unlock all four studios in the navbar. |
| **Script Studio** (`/scripts`) | Scene-by-scene script generation in **English**, **Hinglish**, or **Hindi** for **16:9 Long-Form** videos and **9:16 YouTube Shorts** with hooks, narration, visual directions, and teleprompter export. |
| **Title & CTR Studio** (`/titles`) | Generates mobile-safe titles (`<60` characters) with CTR potential scoring (`0-100`) and live desktop/mobile feed previews. |
| **Description Studio** (`/descriptions`) | Creates search-optimized descriptions with sticky hook lines, automated `00:00` timestamp chapters, bullet takeaways, hashtags, and personal description history. |
| **Thumbnail Studio** (`/thumbnails`) | Interactive 1280&times;720 HTML5 Canvas compositor revealed on **Generate Thumbnail** with aligned preview/editor dimensions, AI concept/scene prompts, subject upload &amp; background removal (`@imgly/background-removal`), neon rim lighting, badges, and PNG export. |
| **Dark-First Theme & Scrollable Spotlight UI** | Defaults to **Dark Mode** (`site_theme` in `localStorage`) with matching studio spotlight backgrounds (`/assets/4685-dark.png` &amp; `/assets/4685.jpg`) that scroll naturally with top lamp clearance across all pages. |
| **Company & Error Pages** | Includes `/about`, `/contact`, `/privacy-policy`, `/terms`, plus custom SSR `/404` and `/500` error pages. |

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
- API keys for **Google Gemini** and/or **Mistral AI**, plus a **Neon PostgreSQL** connection string (`DATABASE_URL`).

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
```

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
| `/api/auth/login` | `POST` | Authenticates (`mode: "login"`) or registers (`mode: "register"`) a creator account and sets the signed `HttpOnly` session cookie |
| `/api/auth/logout` | `POST` | Clears the creator session cookie |
| `/api/auth/me` | `GET` | Returns current authentication status and `@username` |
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

This project builds as a standalone Node.js SSR server via `@astrojs/node`:

```bash
npm run build
node ./dist/server/entry.mjs
```

Configure `GEMINI_API_KEY`, `MISTRAL_API_KEY`, `DATABASE_URL`, and `AUTH_SECRET` in your hosting provider's environment settings (e.g. Railway, Render, Fly.io, DigitalOcean, or a Node VPS), and ensure `HOST=0.0.0.0` and `PORT` are set as required by your platform.

---

## License

All rights reserved &copy; 2026 Free AI Content Creation (`freeaicontentcreation.com`).
