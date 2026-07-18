# ArcBinder Launch Checklist

## Hosting

- [ ] Repository root contains `package.json` and `wrangler.jsonc`
- [ ] Cloudflare install command is `pnpm install`
- [ ] Build command is `pnpm run build`
- [ ] Deploy command is `pnpm exec wrangler deploy`
- [ ] `/api/health` returns `ok: true`
- [ ] Homepage, pricing, dashboard demo, and studio demo load
- [ ] Custom domain and HTTPS work

## Supabase

- [ ] Migration executed successfully
- [ ] Email login enabled
- [ ] Email confirmation decision made
- [ ] Site URL configured
- [ ] Production and local redirect URLs allowed
- [ ] Google provider configured
- [ ] Service role key stored only as a secret
- [ ] Row Level Security tested with two separate users

## Stripe

- [ ] Products and monthly prices created
- [ ] Test and live price IDs kept separate
- [ ] Checkout tested
- [ ] Billing portal configured and tested
- [ ] Webhook endpoint registered
- [ ] Webhook signature verification tested
- [ ] Upgrade, failed payment, cancellation, and reactivation tested

## Security

- [ ] `ARC_ENCRYPTION_KEY` generated and backed up
- [ ] `.dev.vars` not committed
- [ ] No secrets appear in client JavaScript
- [ ] Free-plan server limits tested
- [ ] Custom AI endpoints limited to HTTPS
- [ ] Terms, privacy, acceptable-use, refund, and copyright policies published
- [ ] Rate limiting and abuse monitoring added before broad launch
- [ ] Production security review completed

## Product

- [ ] PageBinder behavior compared with the existing deployed PageBinder tool
- [ ] Import/export tested with long manuscripts
- [ ] Browser autosave and cloud autosave recovery tested
- [ ] Mobile and tablet layouts tested
- [ ] Accessibility audit completed
- [ ] Supported AI model defaults reviewed before launch
- [ ] Customer support address and workflow established
- [ ] Backups and recovery process documented
