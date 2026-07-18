# Deploy ArcBinder to Cloudflare Workers

This edition of ArcBinder is built directly for Cloudflare Workers using the official Cloudflare Vite plugin.

## 1. Put the project in GitHub

Create a new empty GitHub repository and upload the **contents of this folder** so that `package.json`, `wrangler.jsonc`, `src`, and `worker` are at the repository root.

Do not upload:

```text
node_modules
dist
.wrangler
.dev.vars
```

The included `.gitignore` excludes them.

## 2. Create the Cloudflare application

In Cloudflare:

1. Open **Workers & Pages**.
2. Select **Create application**.
3. Choose the option to import or connect a Git repository.
4. Select the ArcBinder repository.
5. Use the repository root as the root directory.

Use these build settings:

```text
Node version: 22
Install command: pnpm install
Build command: pnpm run build
Deploy command: pnpm exec wrangler deploy
```

No output directory needs to be entered manually. The Cloudflare Vite plugin creates the correct Worker and assets configuration during the build.

## 3. Make the first deployment with no variables

The first deployment deliberately requires no Supabase or Stripe values.

ArcBinder will open in demo mode, providing:

- Public marketing site
- Pricing pages
- Interactive project dashboard
- Writing studio
- Codex and planning tools
- PageBinder
- Local browser persistence
- Simulated ArcBinder AI guidance

This proves that Cloudflare deployment works before external services are introduced.

## 4. Confirm these URLs

Replace the example hostname with the Worker URL Cloudflare gives you.

```text
https://YOUR-WORKER.workers.dev/
https://YOUR-WORKER.workers.dev/pricing
https://YOUR-WORKER.workers.dev/studio?demo=true
https://YOUR-WORKER.workers.dev/api/health
```

The health URL should return JSON similar to:

```json
{
  "ok": true,
  "runtime": "cloudflare-workers"
}
```

## 5. Add a custom domain

After the first deployment works:

1. Open the ArcBinder Worker.
2. Open **Settings** or **Domains & Routes**.
3. Add the ArcBinder domain or subdomain.
4. Allow Cloudflare to create the DNS record.
5. Set `APP_URL` to the final HTTPS address.

Example:

```text
APP_URL=https://app.arcbinder.com
```

## 6. Add variables and secrets

Open the Worker's **Variables and Secrets** section.

Add as plain variables:

```text
DEMO_MODE=false
APP_URL=https://your-domain.com
SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_KEY
STRIPE_PRICE_WRITER=price_...
STRIPE_PRICE_STUDIO=price_...
STRIPE_PRICE_PRO=price_...
```

Add as encrypted secrets:

```text
SUPABASE_SERVICE_ROLE_KEY=...
ARC_ENCRYPTION_KEY=...
STRIPE_SECRET_KEY=...
STRIPE_WEBHOOK_SECRET=...
```

Redeploy after changing variables.

## 7. Cloudflare configuration already included

`wrangler.jsonc` already contains:

- Worker entrypoint
- SPA fallback routing
- Static asset binding
- Worker-first API routing for `/api/*`
- Node.js compatibility
- Strict public network fetching
- Observability
- Source map upload

Do not replace it with a Pages-only configuration.

## 8. Local Cloudflare development

```bash
cp .dev.vars.example .dev.vars
pnpm install
pnpm run dev
```

For local demo mode, leave:

```text
DEMO_MODE=true
```

To test real Supabase accounts locally, fill in the values and change it to `false`.

## 9. Troubleshooting

### `pnpm install` says the lockfile is out of sync

Do not manually edit dependency versions in `package.json`. Run:

```bash
npm install
pnpm run check
```

Commit both `package.json` and `package-lock.json` together.

### A React route returns 404

The supplied `wrangler.jsonc` uses:

```jsonc
"not_found_handling": "single-page-application"
```

Do not remove it.

### The site works but login opens demo mode

This means Supabase values are missing or unavailable. Confirm all three:

```text
DEMO_MODE=false
SUPABASE_URL
SUPABASE_ANON_KEY
```

### Stripe Checkout says it is not configured

Confirm `STRIPE_SECRET_KEY` is a secret and that the requested plan has a corresponding `STRIPE_PRICE_*` variable.

### The webhook returns 400

Confirm the endpoint secret belongs to the exact ArcBinder webhook endpoint and that Stripe is sending to:

```text
https://your-domain.com/api/stripe/webhook
```
