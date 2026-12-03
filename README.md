# Account

Standalone account front end extracted from `subscription-site`, plus the smallest backend that the memory-only session needs.

**Front end (Next.js pages + MUI):** sign in / up / reset, email verification links, profile, password, subscriptions,
billing, API key, and `/sso` for other apps.

**Backend (a few API routes, Redis only):** `session/*` (login, register, profile, token, logout), `auth/reset|action`,
`sso/authorize|exchange`, `health`. It talks to Firebase over public REST APIs (no service account) and keeps
`opaque handle -> Firebase tokens` in Redis. It contains **no Stripe and no Browndog code**.

**Everything else is subscription-site's backend**, called exactly as before from the browser:
`${NEXT_PUBLIC_STACK_AUTH_DOMAIN}/api/greywolf/{getStripeProducts,getSubscriptions,cancelSubscription,
stripe-create-checkout-session,stripe-create-billing-session,getSubscriberApiKey,resetSubscriberApiKey}`
(see `src/util/greywolf.js`).

## Social sign-in
Like subscription-site: set `NEXT_PUBLIC_AUTH_PROVIDERS=google,facebook,twitter,github` (the enabled buttons) and the
`NEXT_PUBLIC_FIREBASE_*` web config; enable each provider in the Firebase console and add your domain to its authorized
domains. The Firebase SDK is used only for the popup, with in-memory persistence, and is signed out immediately; its
tokens go to `/api/session/social`, which verifies them with Google and stores them in Redis like any other session.

## Session rules
No cookies, no localStorage/sessionStorage/IndexedDB. The handle (256-bit random, not a JWT) lives in JS memory; a
full page reload signs out. Redis stores only a SHA-256 of the handle. The browser never sees a Firebase token: `/api/session/token` exchanges the server-held Firebase ID token with greywolf
(`${GREYWOLF_URL}/auth/token`) for a 15-minute greywolf user token, kept in memory solely to call `api/greywolf/*`.
Greywolf must include the `auth/token` route and dual-accept `requireAuth` from `greywolf-patch.zip`.

## Run
```
cp .env.example .env.local   # fill in
npm install && npm run build && npm start      # port 3100 (set in package.json, deploy/ecosystem.config.cjs and Nginx), Redis 6.2+ required
npm test                                       # unit tests + end-to-end (needs redis-server + a prior build)
```
Deploy: `deploy/nginx-account.conf`, `deploy/ecosystem.config.cjs`. Other apps: `docs/INTEGRATION.md`.
Set the Firebase email-template action URL to `https://<domain>/account/firebase-action`.

## Not included (was in subscription-site)
Referrals, invites, coupons and subscription metadata screens, and all product/dashboard pages.
