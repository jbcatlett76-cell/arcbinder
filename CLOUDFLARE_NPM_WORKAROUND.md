# Cloudflare npm crash workaround

Cloudflare's default npm 10.9.2 install can fail with:

    npm error Exit handler never called!

This release bypasses npm and uses pnpm, which is already installed in Cloudflare Workers Builds.

## Required Cloudflare settings

Open your Worker, then go to **Settings > Build**.

### Build variables and secrets

Add:

    SKIP_DEPENDENCY_INSTALL = true
    PNPM_VERSION = 10.11.1
    NODE_VERSION = 22.16.0

### Commands

Use:

    Build command: pnpm install --no-frozen-lockfile && pnpm run build
    Deploy command: pnpm exec wrangler deploy
    Non-production deploy command: pnpm exec wrangler versions upload

### Root directory

Leave blank when `package.json` and `wrangler.jsonc` are at the repository root.

## Repository files

This version intentionally has:

- `package.json`
- no `package-lock.json`
- `packageManager: pnpm@10.11.1`

Do not restore the old `package-lock.json`, because its presence can cause Cloudflare to choose npm again.
