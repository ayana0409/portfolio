# Interactive Portfolio & Edge AI Assistant

A high-performance, interactive developer portfolio for **Dương Đoàn Thuận** (Backend Developer — C#, .NET), featuring a SpaceX-inspired dark UI, a 3D interactive project flipbook, bilingual support (`EN` / `VI`), and an Edge-powered Gemini AI assistant running on Cloudflare Workers.

- **Live Site:** [https://thuandd.pages.dev](https://thuandd.pages.dev)
- **Architecture Spec:** [Portfolio_Architecture_Spec.md](./Portfolio_Architecture_Spec.md)
- **Worker Guide:** [worker/README.md](./worker/README.md)

---

## Key Features

- **Cinematic SpaceX-Inspired UI:** Fullscreen hero banner with orbital visuals (`OrbitalGlobe3D`, `OrbitalTrajectory`, `SpaceXLaunchHUD`), cosmic background, GSAP scroll animations, and 3D tilt effects.
- **Interactive 3D Project Flipbook:** Built with `react-pageflip` (`ProjectBook`), including project detail views and technical document modals (`DocumentsModal`).
- **Career Experience & Skills Matrix:** Categorized backend/frontend/DevOps skill matrix and an interactive career timeline with a deep-dive drawer.
- **Edge Gemini AI Assistant (`ChatBot`):**
  - Proxied securely through a Cloudflare Worker (`POST /api/chat`) so no API keys are exposed on the client.
  - Grounded dynamically against `src/data/portfolioData.json` (fetched from GitHub Raw with 5-minute Edge caching and local fallback).
  - Supports **Gemini Function Calling** (`fetchRepositoryDocument`) to retrieve deep-dive project specs from `docs/projects/` on demand.
  - Protected by strict CORS origin checks, a per-IP sliding-window rate limiter (`10 req/min`), and a `200,000` token ceiling guard.
- **Visitor Analytics & Bot Shield:**
  - Lightweight client tracker (`src/services/tracker.js`) logs non-bot visits to Cloudflare D1 (`portfolio_access_history`) via `POST /api/track`.
  - Protected log inspection endpoint (`GET /api/logs`) and CLI query script (`npm run logs`).
  - Cloudflare Pages Edge Middleware (`functions/_middleware.js`) blocks automated scrapers and AI crawlers with `403 Forbidden`.
- **Bilingual & Theme Support:** Instant `EN` / `VI` language switching (`react-i18next`) and theme toggling.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 6, Tailwind CSS 3, GSAP (`@gsap/react`), `react-pageflip`, `react-i18next` |
| **Edge Backend** | Cloudflare Workers (ES Modules), Wrangler 3, Google Gemini REST API |
| **Database** | Cloudflare D1 (`portfolio-db`) |
| **Middleware** | Cloudflare Pages Functions (`functions/_middleware.js`) |
| **CI/CD & Hosting** | GitHub Actions -> GitHub Pages (Frontend), Cloudflare Edge (Worker) |

---

## Project Structure

```text
Portfolio/
├── .github/workflows/
│   └── deploy.yml              # GitHub Actions workflow for GitHub Pages
├── docs/projects/              # Technical specs & guides read by AI Function Calling
├── functions/
│   └── _middleware.js          # Cloudflare Pages Edge Bot Shield
├── public/                     # Static public assets
├── src/
│   ├── assets/                 # Images, videos, and global stylesheet
│   ├── components/
│   │   ├── common/             # Header, Footer, LanguageToggle, ThemeToggle, Orbital UI
│   │   └── layouts/            # MainLayout
│   ├── config/                 # Typography configuration
│   ├── data/
│   │   └── portfolioData.json  # Single source of truth for portfolio & AI grounding
│   ├── features/               # Modular sections (hero, about, skills, experience, projects, contact, chat)
│   ├── hooks/                  # Custom hooks (useGSAPAnimations, use3DTilt, useScrollSnap, etc.)
│   ├── i18n/                   # Bilingual translations (en / vi)
│   ├── services/               # Visitor tracking service (tracker.js)
│   └── utils/                  # Shared helper functions
├── worker/
│   ├── src/
│   │   ├── index.js            # Cloudflare Worker (/api/chat, /api/track, /api/logs)
│   │   └── docsBundle.json     # Bundled fallback technical docs
│   ├── schema.sql              # Cloudflare D1 schema (portfolio_access_history)
│   ├── wrangler.toml           # Worker & D1 configuration
│   └── .dev.vars.example       # Local Worker environment template
├── .env.example                # Local Vite environment template
├── package.json                # Unified frontend & worker scripts
└── vite.config.js              # Vite config (supports GitHub Pages & Cloudflare Pages)
```

---

## Getting Started

### Prerequisites

- **Node.js** `20+` and **npm**
- **Google Gemini API Key** (from Google AI Studio) if running the AI Worker locally
- **Cloudflare account** (optional, required only for deploying the Worker or querying remote D1 logs)

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

**Frontend (optional for local Worker integration):**

```bash
cp .env.example .env
```

In `.env`:
```env
VITE_API_CHAT_URL=http://localhost:8787/api/chat
```

**Cloudflare Worker (local development):**

```bash
cp worker/.dev.vars.example worker/.dev.vars
```

Update `worker/.dev.vars`:
```env
GEMINI_API_KEY="your_gemini_api_key_here"
GEMINI_MODEL="gemini-3.1-flash-lite"
LOGS_ADMIN_SECRET="your_secret_admin_key_for_logs"
```

### 3. Run Locally

Start the frontend development server:
```bash
npm run dev
```

In a separate terminal, start the Cloudflare Worker locally (`http://localhost:8787`):
```bash
npm run worker:dev
```

---

## Available Scripts

All commands can be run from the repository root:

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Build the production frontend bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint across the repository |
| `npm run worker:dev` | Run the Cloudflare Worker locally via Wrangler |
| `npm run worker:deploy` | Deploy the Worker to Cloudflare Edge |
| `npm run logs` | Query the latest 15 visitor records from remote Cloudflare D1 |
| `npm run secret:logs` | Set `LOGS_ADMIN_SECRET` on the deployed Cloudflare Worker |

---

## Deployment

### Frontend (GitHub Pages / Cloudflare Pages)

- **GitHub Pages:** Pushing to `main` automatically triggers [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml), which builds `dist/` with `base: '/portfolio/'` and deploys to GitHub Pages.
- **Cloudflare Pages:** `vite.config.js` automatically switches `base` to `'/'` when `CF_PAGES` is set, and `functions/_middleware.js` activates Edge Bot Shield protection.

### Backend (Cloudflare Worker & D1)

1. Set production secrets on Cloudflare:
   ```bash
   npx wrangler secret put GEMINI_API_KEY --config worker/wrangler.toml
   npm run secret:logs
   ```
2. (First-time D1 setup) Initialize the database schema:
   ```bash
   npx wrangler d1 execute portfolio-db --remote --config worker/wrangler.toml --file=worker/schema.sql
   ```
3. Deploy the Worker:
   ```bash
   npm run worker:deploy
   ```

### Updating Portfolio Content

1. Edit [`src/data/portfolioData.json`](./src/data/portfolioData.json) (or add/update specs in `docs/projects/`).
2. Commit and push to `main` — GitHub Actions redeploys the frontend, and the Cloudflare Worker automatically syncs the updated JSON from GitHub Raw.
