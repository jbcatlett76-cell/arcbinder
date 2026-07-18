# Supabase, Google Login, and Stripe Setup

Complete this only after the Cloudflare demo deployment works.

## Supabase

### Create the database

1. Create a Supabase project.
2. Open **SQL Editor**.
3. Copy all of `supabase/migrations/001_arcbinder.sql`.
4. Run it once.

The migration creates:

- `profiles`
- `projects`
- `provider_keys`
- `subscriptions`
- Row Level Security policies
- New-user profile trigger
- Backfill for existing Supabase users

### Add Cloudflare values

From Supabase project settings, copy:

```text
Project URL        → SUPABASE_URL
Anon/public key    → SUPABASE_ANON_KEY
Service role key   → SUPABASE_SERVICE_ROLE_KEY
```

The service role key must be stored as a Cloudflare encrypted secret.

### Configure email login

In Supabase Authentication:

1. Enable email authentication.
2. Decide whether email confirmation is required.
3. Set the Site URL to the final ArcBinder URL.
4. Add redirect URLs for both the Worker address and custom domain.

Examples:

```text
https://YOUR-WORKER.workers.dev/auth/callback
https://your-domain.com/auth/callback
http://localhost:5173/auth/callback
```

### Configure Google login

1. Create a Google OAuth web application in Google Cloud.
2. Use the Supabase callback URL as the Google authorized redirect URI:

```text
https://YOUR_PROJECT.supabase.co/auth/v1/callback
```

3. Copy the Google client ID and client secret into the Google provider settings in Supabase Authentication.
4. Keep the ArcBinder `/auth/callback` URLs in the Supabase redirect allow list.

ArcBinder users can now choose either email/password or Continue with Google.

## ArcBinder encryption key

Provider keys are encrypted before storage using AES-GCM inside the Cloudflare Worker.

Generate a long secret:

```bash
openssl rand -base64 48
```

Store it in Cloudflare as:

```text
ARC_ENCRYPTION_KEY
```

Changing this value later will make previously stored provider keys unreadable. Back it up securely.

## Stripe subscriptions

### Create recurring products and prices

Create monthly recurring prices for:

- ArcBinder Writer
- ArcBinder Studio
- ArcBinder Professional

Copy each `price_...` identifier into Cloudflare:

```text
STRIPE_PRICE_WRITER
STRIPE_PRICE_STUDIO
STRIPE_PRICE_PRO
```

Store the Stripe secret key as:

```text
STRIPE_SECRET_KEY
```

Use test-mode values until the complete purchase flow has been tested.

### Configure the customer portal

In Stripe Billing, configure the customer portal to allow the actions you want, such as:

- Update payment method
- View invoices
- Cancel subscription
- Change subscription plan

### Create the webhook

Use this endpoint:

```text
https://your-domain.com/api/stripe/webhook
```

Subscribe to:

```text
checkout.session.completed
customer.subscription.created
customer.subscription.updated
customer.subscription.deleted
```

Copy the endpoint signing secret into Cloudflare:

```text
STRIPE_WEBHOOK_SECRET
```

ArcBinder verifies the signature and synchronizes subscription status into Supabase.

## Final activation

Set these Cloudflare variables:

```text
DEMO_MODE=false
APP_URL=https://your-domain.com
```

Redeploy and test this sequence:

1. Create an email account.
2. Verify the email.
3. Sign out and back in.
4. Sign in through Google.
5. Create and edit a cloud project.
6. Connect one AI provider.
7. Complete a Stripe test subscription.
8. Open the billing portal.
9. Cancel the test subscription.
10. Confirm the ArcBinder account returns to the Free tier after Stripe updates it.
