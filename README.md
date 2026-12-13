<div align="center">
  <img src="./public/favicon.svg" alt="Free AI Content Creator logo" width="72" height="72" />
  <h1>Free AI Content Creator</h1>
  <p><strong>Free AI tools for YouTube creators: scripts, titles, descriptions, and thumbnails in one place.</strong></p>

  <p>
    <a href="https://freeaicontentcreator.com"><strong>Try the live app →</strong></a>
    &nbsp;·&nbsp;
    <a href="https://github.com/mayankrajput5455/freeaicontentcreation">View source on GitHub</a>
  </p>

  <img src="./public/assets/og-image.png" alt="Free AI Content Creator banner" width="100%" />
</div>

---

## What is this?

**Free AI Content Creator** is a free web app that turns one video idea into a complete YouTube package:

> **Idea → Script → Title → Description → Thumbnail**

Type in a topic and the app uses AI to write a scene-by-scene script, suggest click-worthy titles, build an SEO-friendly description with chapters, and design a 1280×720 thumbnail. Create a free account to keep every result in your personal history.

It is built for both **long-form videos (16:9)** and **YouTube Shorts (9:16)**.

---

## Screenshots

<p align="center">
  <img src="./docs/screenshots/home.jpg" alt="Free AI Content Creator home page" width="49%" />
  <img src="./docs/screenshots/tools.jpg" alt="The four creator studios" width="49%" />
</p>

| Script Studio | Title & CTR Studio |
| :---: | :---: |
| ![Script Studio](docs/screenshots/script-studio.jpg) | ![Title and CTR Studio](docs/screenshots/title-studio.jpg) |

| Description Studio | Thumbnail Studio |
| :---: | :---: |
| ![Description Studio](docs/screenshots/description-studio.jpg) | ![Thumbnail Studio](docs/screenshots/thumbnail-studio.jpg) |

<p align="center">
  <img src="./docs/screenshots/account-modal.jpg" alt="Creator account sign-in modal" width="60%" />
</p>

---

## What you can do

### 🎬 Script Studio — `/scripts`

- Generates scene-by-scene scripts for **long videos (16:9, 8–12 minutes)** and **Shorts (9:16, about 60 seconds)**.
- Supports **20 languages**, including English, Hindi, Hinglish, Spanish, Portuguese, French, German, Arabic, Japanese, Korean, Chinese, and more.
- Includes the opening hook, spoken narration, camera directions, B-roll cues, and sound-effect suggestions.
- Lets you copy the teleprompter narration with one click.

### 🏷️ Title & CTR Studio — `/titles`

- Generates **5 title variations** per idea.
- Keeps titles **under 60 characters** so they do not get cut off on mobile.
- Gives each title a **CTR score from 0 to 100**.
- Previews the title in simulated desktop and mobile YouTube feeds.

### 📝 Description Studio — `/descriptions`

- Writes a search-friendly description with a strong opening hook.
- Adds automatic **`00:00` timestamp chapters**, bullet takeaways, and hashtags.
- Lets you copy the finished description and keeps a per-account history.

### 🖼️ Thumbnail Studio — `/thumbnails`

- Starts from a proven style: **MrBeast Viral, MKBHD Tech, Hormozi Pro, Mystery Hook, or Before/After**.
- Generates a **1280×720 AI background** (FLUX).
- Lets you upload your face or product photo and **automatically removes the background**.
- Includes an in-browser editor for the headline, sub-label, badge, colors, subject position, neon rim light, and YouTube safe margins.
- Exports a ready-to-upload **1280×720 PNG**.

### 👤 Free creator accounts

- Sign up with a username, email, and strong password.
- **Verify your email** before signing in.
- Sign in with either your **username or email**.
- Resend the verification email, reset a forgotten password, or change your password/email later.
- Sessions stay signed in for 30 days.

### 🗂️ Personal history

Every script, title set, description, and thumbnail generated while signed in is saved under your username. From your account panel you can:

- Filter by content type.
- Expand and preview a past result.
- Copy it again.
- Delete items you no longer need.

### 🎨 Simple, polished UI

- Dark mode by default, with a light mode toggle.
- Works on desktop and mobile.
- Separate studio pages for each tool, plus About, Contact, Privacy Policy, and Terms pages.

---

## How it works

1. **Create a free account** to save your work, then verify your email.
2. **Open a studio** from the home page.
3. **Enter your video idea** and choose your options.
4. **Generate**, then copy or download the result.
5. Your work is **saved to your history** for next time.

---

## Tech stack

| Part | Technology |
| :--- | :--- |
| Framework | [Astro](https://astro.build) with server-side rendering |
| Hosting | Cloudflare Workers (`@astrojs/cloudflare` + Wrangler) |
| Styling | [Tailwind CSS v4](https://tailwindcss.com) |
| AI text | Google Gemini and Mistral AI, with automatic fallback |
| AI images | FLUX via Pollinations |
| Database | [Neon Serverless PostgreSQL](https://neon.tech) |
| Email | [Resend](https://resend.com) |
| Auth | Node `crypto` (`scrypt` password hashing + HMAC-SHA256 signed cookies) |
| Image editing | HTML5 Canvas + `@imgly/background-removal` |
| Local runtime | Node.js `>=22.23.4` |

---

## Run it locally

### 1. What you need

- [Node.js](https://nodejs.org) **22.23.4 or newer**
- A **Neon PostgreSQL** database (the free tier is enough)
- At least one AI key: **Google Gemini** or **Mistral AI** (for real AI results)
- Optional: a **Resend** account for verification, password-reset, and contact emails

### 2. Install

```bash
git clone https://github.com/mayankrajput5455/freeaicontentcreation.git
cd freeaicontentcreation
npm install
```

### 3. Add your environment variables

Create a file named `.env` in the project root:

```env
DATABASE_URL=postgresql://user:password@host/dbname?sslmode=require
GEMINI_API_KEY=your_gemini_api_key
MISTRAL_API_KEY=your_mistral_api_key
AUTH_SECRET=your_long_random_secret
RESEND_API_KEY=your_resend_api_key
PUBLIC_SITE_URL=http://localhost:4321
```

| Variable | Required? | What it does |
| :--- | :--- | :--- |
| `DATABASE_URL` | **Yes** | Neon PostgreSQL connection string. Tables are created automatically on first use. |
| `GEMINI_API_KEY` | Recommended | Google Gemini key for scripts, titles, descriptions, and thumbnail concepts. |
| `MISTRAL_API_KEY` | Recommended | Mistral key, used when Gemini is unavailable or fails. |
| `AUTH_SECRET` | Recommended | Signs session cookies. If omitted, a secret is derived from `DATABASE_URL`; use a long random value in production. |
| `RESEND_API_KEY` | Optional | Sends verification, password-reset, and contact-form emails. Without it, email links are printed to the server console and the contact form shows as unavailable. |
| `PUBLIC_SITE_URL` | Optional | Base URL used in email links. Defaults to `https://freeaicontentcreator.com`. |

> **Tip:** Keep `.env` private. Never commit API keys or database credentials.

> **No AI key?** The app still runs and returns built-in sample content, but real AI output requires at least one AI key.

### 4. Start the development server

```bash
npm run dev
```

Open **http://localhost:4321** in your browser.

### Common problems

| Problem | Fix |
| :--- | :--- |
| `DATABASE_URL is not configured` | Add `DATABASE_URL` to `.env`, then restart the dev server. |
| AI results look like generic sample text | No AI key is configured, or both Gemini and Mistral failed. Check your keys and the server logs. |
| Verification email never arrives | Check `RESEND_API_KEY` and verify your sending domain in Resend. Without the key, the verification link is printed in the server console. |
| Contact form says it is unavailable | Resend is not configured. Email `support@freeaicontentcreator.com` directly. |

---

## Available scripts

| Command | What it does |
| :--- | :--- |
| `npm run dev` | Starts the local development server |
| `npm run build` | Creates a production build in `dist/` |
| `npm run preview` | Previews the production build locally |
| `npm run deploy` | Builds the site and deploys it to Cloudflare Workers |
| `npm run astro -- ...` | Runs the Astro CLI directly (for example, `npm run astro -- info`) |

---

## API endpoints

All API routes live under `/api`.

| Endpoint | Method | Purpose |
| :--- | :--- | :--- |
| `/api/auth/login` | `POST` | Signs in (`mode: "login"`) or registers (`mode: "register"`). Registration sends a verification email instead of signing in. |
| `/api/auth/logout` | `POST` | Signs out and clears the session cookie. |
| `/api/auth/me` | `GET` | Returns the current user, if signed in. |
| `/api/auth/check-username` | `GET` | Checks whether a username is available during sign-up. |
| `/api/auth/resend-verification` | `POST` | Sends a fresh verification email. |
| `/api/auth/change-password` | `POST` | Changes the signed-in user's password and/or email. |
| `/api/auth/forgot-password` | `POST` | Sends a one-time password-reset link. |
| `/api/auth/reset-password` | `POST` | Resets the password with a valid token and signs the user in. |
| `/api/contact` | `POST` | Validates and emails the public contact form. |
| `/api/history` | `GET`, `DELETE` | Lists (`GET`) or deletes (`DELETE ?id=`) the signed-in user's saved results. |
| `/api/generate-script` | `POST` | Generates a long-form or Shorts script and saves it when signed in. |
| `/api/generate-metadata` | `POST` | Generates titles, descriptions, chapters, and tags, and saves them when signed in. |
| `/api/generate-thumbnail` | `POST` | Generates thumbnail concepts and prompts, and saves them when signed in. |

---

## Project structure

```text
├── public/                 # Static assets: spotlight art, favicons, banner, robots.txt, sitemap.xml
├── docs/screenshots/       # Screenshots used in this README
├── src/
│   ├── components/         # Navbar, AccountModal, Hero, studio widgets, history, footer
│   ├── layouts/            # Shared page shells, SEO metadata, and JSON-LD
│   ├── lib/                # AI routing, auth, database, email, fallback content
│   ├── pages/              # Pages and /api routes
│   └── styles/             # Tailwind v4 styles and light/dark theme tokens
├── astro.config.mjs        # Astro config: Cloudflare adapter + Tailwind
├── wrangler.jsonc          # Cloudflare Worker config
└── package.json
```

---

## Deployment

This project deploys as a **Cloudflare Worker**.

### 1. Build locally (optional check)

```bash
npm run build
```

This only creates the build. It does not publish anything.

### 2. Sign in to Cloudflare

```bash
npx wrangler login
```

### 3. Deploy

```bash
npm run deploy
```

### 4. Add production secrets

Add these in the Cloudflare dashboard under **Workers & Pages → your Worker → Settings → Variables**, or with Wrangler:

```bash
npx wrangler secret put DATABASE_URL
npx wrangler secret put GEMINI_API_KEY
npx wrangler secret put MISTRAL_API_KEY
npx wrangler secret put AUTH_SECRET
npx wrangler secret put RESEND_API_KEY
npx wrangler secret put PUBLIC_SITE_URL
```

Secrets are available immediately; you do not need to redeploy after adding them. Set `PUBLIC_SITE_URL` to your production URL (for example, `https://freeaicontentcreator.com`).

Finally, make sure the Worker is connected to the **`freeaicontentcreator.com`** custom domain in Cloudflare.

---

## License

All rights reserved © 2026 Free AI Content Creator (freeaicontentcreator.com).
