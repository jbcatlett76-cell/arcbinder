# ArcBinder

**Plan the world. Write the story. Bind the book.**

ArcBinder is a Cloudflare-native commercial writing studio. It combines manuscript drafting, scene planning, a living Codex, bring-your-own-key AI assistance, manuscript review, and PageBinder formatting in one React application backed by a Cloudflare Worker.

This repository was created from Cloudflare's official React + Vite + Workers starter. It does not use Next.js or OpenNext.

## What is included

- Polished public landing site and pricing pages
- Email/password registration and login through Supabase
- Google OAuth through Supabase
- Password reset flow
- Protected subscriber dashboard
- Local interactive demo that works before any services are configured
- Cloud project creation, update, loading, and deletion
- Manuscript editor with chapters, status, summaries, notes, and autosave
- Scene planning board
- Character, location, object, lore, and research Codex
- BYOK connections for OpenAI, Anthropic, Gemini, OpenRouter, and compatible custom APIs
- AES-GCM encryption for saved provider credentials
- AI requests routed through the Cloudflare Worker so provider keys never enter browser storage
- Review tools for word counts, repetition, manuscript structure, and project statistics
- Integrated PageBinder workspace with chapter detection, table of contents, undo/redo, import, print, and HTML export
- Stripe recurring Checkout, customer billing portal, and verified webhook synchronization
- Server-side Free-plan limits for projects and connected AI providers
- Row Level Security migration for Supabase
- GitHub Actions verification workflow

## Native Cloudflare architecture

```text
Browser
  ├─ React 19 + React Router + Vite
  ├─ Supabase browser authentication
  └─ ArcBinder writing workspace
         │
         ▼
Cloudflare Worker
  ├─ /api/projects
  ├─ /api/keys
  ├─ /api/ai/chat
  ├─ /api/stripe/checkout
  ├─ /api/stripe/portal
  └─ /api/stripe/webhook
         │
         ├─ Supabase Auth + PostgreSQL
         ├─ Stripe Billing
         └─ User-selected AI providers
```

## Run locally in demo mode

No accounts or credentials are required for the first run.

```bash
pnpm install
pnpm run dev
```

Open the local URL printed by Vite. ArcBinder will automatically use demo mode when Supabase is not configured. Demo projects are stored in the browser's local storage.

## Verification commands

```bash
pnpm run lint
pnpm run build
pnpm exec wrangler deploy --dry-run
```

Or run all three:

```bash
pnpm run check
```

## Deploy to Cloudflare first

The safest order is:

1. Deploy this untouched repository to Cloudflare.
2. Confirm that the public site and interactive demo work.
3. Create and connect Supabase.
4. Add Google login.
5. Create and connect Stripe.
6. Attach the final domain.

See [CLOUDFLARE_DEPLOYMENT.md](./CLOUDFLARE_DEPLOYMENT.md) for exact settings.

## Enable real accounts and subscriptions

1. Create a Supabase project.
2. Run `supabase/migrations/001_arcbinder.sql` in the Supabase SQL Editor.
3. Add the Supabase URL and keys to Cloudflare.
4. Configure Supabase email authentication and Google OAuth.
5. Create monthly recurring prices in Stripe.
6. Add the Stripe price IDs and secrets to Cloudflare.
7. Register the ArcBinder Stripe webhook.
8. Set `DEMO_MODE=false` and redeploy.

See [SERVICES_SETUP.md](./SERVICES_SETUP.md).

## Environment variables

### Plain Worker variables

```text
DEMO_MODE=false
APP_URL=https://your-arcbinder-domain.com
SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
STRIPE_PRICE_WRITER=price_...
STRIPE_PRICE_STUDIO=price_...
STRIPE_PRICE_PRO=price_...
```

### Encrypted Worker secrets

```text
SUPABASE_SERVICE_ROLE_KEY=...
ARC_ENCRYPTION_KEY=...
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

Generate a long encryption secret locally with:

```bash
openssl rand -base64 48
```

Never commit `.dev.vars` or production secrets.

## Important source locations

```text
src/pages/Home.tsx                Public homepage
src/pages/Login.tsx               Email and Google authentication UI
src/pages/Dashboard.tsx           Project library
src/pages/Studio.tsx              Writing suite and PageBinder
src/lib/auth.tsx                  Supabase session state
worker/index.ts                   Cloudflare API routes
worker/crypto.ts                  AES-GCM and webhook cryptography
worker/supabase.ts                Auth verification and REST access
worker/stripe.ts                  Stripe REST and signature verification
supabase/migrations/001_arcbinder.sql
wrangler.jsonc                    Cloudflare configuration
```

## Subscription enforcement

The Worker currently enforces these Free-plan limits:

- Two cloud projects
- One connected AI provider

Paid tier status is updated from verified Stripe subscription webhooks. Subscription fields cannot be edited by authenticated users through Supabase Row Level Security.

## Before a public commercial launch

The current repository is a strong deployable product foundation, not a claim of complete feature parity with every mature writing platform. Before taking public payments, complete legal pages, production email templates, automated backups, abuse controls, rate limiting, usage analytics, accessibility testing, cross-browser testing, Stripe tax decisions, and a full security review.

Recommended future product work includes DOCX/EPUB generation, richer revision history, series-wide retrieval, collaboration, comments, tracked changes, timeline visualization, mobile editing, and an administrative support console.
