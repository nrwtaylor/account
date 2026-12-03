# Account

Standalone account front end extracted from `subscription-site`. **No backend, no Redis, no server secrets.**

- **Login:** the Firebase SDK, used exactly as in subscription-site (default persistence: restored on reload, tokens
  refreshed silently, cleared on sign-out). Email/password, Google/Facebook/Twitter/GitHub via
  `NEXT_PUBLIC_AUTH_PROVIDERS`, password reset, email verification, email-action links (`/firebase-action`).
- **Settings:** profile, password, email change, subscriptions, billing, API key. All subscription/billing/API-key calls
  are subscription-site's: `${NEXT_PUBLIC_STACK_AUTH_DOMAIN}/api/greywolf/*` with the Firebase ID token. Account contains
  no Stripe or Browndog logic.
- **Other apps on the same domain** never import Firebase. They use the separate `account-client` repo, which embeds the hidden
  `/account/bridge` page (answers its same-origin parent only) to get the signed-in user and a short-lived token.
  Because Firebase persistence is per origin, signing in on Account signs in everything on the domain.
- **Sign-in redirects:** `/account/auth/signin?next=/path`; only same-origin paths are honoured.

## Install
The bridge page imports its message handler from the `account-client` repo, so Account depends on it like every other app.
In `package.json` replace `YOUR_GITHUB_USER` in the `account-client` dependency, then `npm install` (needs git + github.com access).
To work on both at once: `npm install ../account-client` (a local link), and switch back before committing.

## Run
```
cp .env.example .env.local    # fill in (all NEXT_PUBLIC_*; rebuild after any change)
npm install && npm run build && npm start      # port 3100 (set in package.json / deploy/ecosystem.config.cjs / Nginx)
npm test                                       # run `npm run build` first (header tests boot the build)
```
Set the Firebase email-template action URL to `https://<domain>/account/firebase-action`, and add your domain to
Firebase authorized domains. Other apps: see the `account-client` repo.

## Security notes
- Firebase tokens live in browser storage managed by the SDK (same exposure as subscription-site today). An XSS bug in any
  app on the domain could ask the bridge for a token; use a strict CSP in each app.
- Only `/bridge` can be framed, and only by the same origin; every other page is `frame-ancestors 'none'`.
- Not included from subscription-site: referrals, invites, coupons, and the product/dashboard pages.
