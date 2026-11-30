<div align="center">
  <img src="./public/favicon.svg" alt="Free AI Content Creation Logo" width="64" height="64" />
  <h1>Free AI Content Creation</h1>
  <p>
    <strong>An un-gated, fast YouTube production &amp; optimization suite built with Astro, Tailwind CSS v4, Mistral AI, Gemini, and Neon PostgreSQL.</strong>
  </p>
  <p>
    <a href="https://freeaicontentcreation.com">Live Site</a> •
    <a href="#features">Features</a> •
    <a href="#tech-stack">Tech Stack</a> •
    <a href="#getting-started">Getting Started</a> •
    <a href="#project-structure">Project Structure</a> •
    <a href="#deployment">Deployment</a>
  </p>
</div>

---

## Overview

**Free AI Content Creation** (`freeaicontentcreation.com`) is a full-stack web application that helps YouTube creators go from a raw video topic to publish-ready scripts, CTR-scored titles, SEO descriptions with `00:00` chapters, and 1280&times;720 thumbnails—without account walls, credit limits, or watermarks.

---

## Features

| Studio / Route | Description |
| :--- | :--- |
| **Script Studio** (`/scripts`) | Scene-by-scene script generation for **16:9 Long-Form** videos and **9:16 YouTube Shorts** with hooks, narration, and visual cues. |
| **Title & CTR Studio** (`/titles`) | Generates mobile-safe titles (`<60` characters) with CTR potential scoring and feed previews. |
| **Description Studio** (`/descriptions`) | Creates search-optimized descriptions with above-the-fold summaries, `00:00` timestamp chapters, and hashtags. |
| **Thumbnail Studio** (`/thumbnails`) | In-browser HTML5 Canvas 1280&times;720 compositor with AI background generation, creator cutout upload, rim lighting, safe-margin overlays, and PNG export. |
| **Custom API Key Support** | Users can optionally configure their own API key in the browser (`localStorage`) via the navbar modal. |
| **Dark & Light Theme** | Class-based dark/light mode toggle (`dark` default) with persistent user preference. |
| **Company & Error Pages** | Includes `/about`, `/contact`, `/privacy-policy`, `/terms`, plus custom SSR `/404` and `/500` error pages. |

---

## Tech Stack

- **Framework:** [Astro](https://astro.build) (`output: 'server'` with `@astrojs/node` standalone adapter)
- **Styling:** [Tailwind CSS v4](https://tailwindcss.com) (`@tailwindcss/vite`)
- **AI Providers:** Mistral AI & Google Gemini (with automatic fallback in `src/lib/ai-engine.ts`)
- **Database:** [Neon Serverless PostgreSQL](https://neon.tech) (`@neondatabase/serverless`)
- **Runtime:** Node.js `>=22.23.4`

---

## Getting Started

### 1. Prerequisites

- **Node.js** `>=22.23.4`
- **npm** (or compatible package manager)
- API keys for **Mistral AI** and/or **Google Gemini**, plus a **Neon PostgreSQL** connection string (if using history persistence).

### 2. Installation

```bash
git clone <your-repository-url>
cd freeaicontentcreation.com
npm install
```

### 3. Environment Variables

Create a `.env` file in the project root:

```env
MISTRAL_API_KEY=your_mistral_api_key
GEMINI_API_KEY=your_gemini_api_key
DATABASE_URL=postgresql://user:password@host/dbname?sslmode=require
```

> **Note:** Never commit `.env` or API secrets to version control.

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

| Endpoint | Purpose |
| :--- | :--- |
| `/api/generate-script` | Generates structured long-form or Shorts video scripts |
| `/api/generate-metadata` | Generates CTR-scored titles, SEO descriptions, chapters, and tags |
| `/api/generate-thumbnail` | Generates AI thumbnail backgrounds / concepts |
| `/api/history` | Reads and persists generation history via Neon PostgreSQL |

---

## Project Structure

```text
├── public/                 # Static assets, favicons, manifest, robots.txt, sitemap.xml
├── src/
│   ├── assets/             # Local SVG assets
│   ├── components/         # UI components (Navbar, Footer, Hero, Studios, Modals, FAQ)
│   ├── layouts/            # Layout.astro (base shell + SEO/JSON-LD) & InfoPageLayout.astro
│   ├── lib/                # AI engine router, Mistral/Gemini clients, Neon DB, types
│   ├── pages/              # App pages, legal pages, error pages (404/500), and API routes
│   └── styles/             # global.css (Tailwind v4 & theme tokens)
├── astro.config.mjs        # Astro server config with @astrojs/node & Tailwind Vite plugin
└── package.json
```

---

## Deployment

This project builds as a standalone Node.js SSR server via `@astrojs/node`:

```bash
npm run build
node ./dist/server/entry.mjs
```

Configure `MISTRAL_API_KEY`, `GEMINI_API_KEY`, and `DATABASE_URL` in your hosting provider's environment settings (e.g. Railway, Render, Fly.io, DigitalOcean, or a Node VPS), and ensure `HOST=0.0.0.0` and `PORT` are set as required by your platform.

---

## License

All rights reserved &copy; 2026 Free AI Content Creation (`freeaicontentcreation.com`).
