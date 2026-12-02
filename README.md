# Account

Central identity, profile, subscription, billing and application-access portal evolved from the supplied `subscription-site` Next.js application.

## Stack
- Next.js 14 Pages Router, React 19, Material UI 7
- Firebase Authentication (server-side Identity Toolkit REST) and Firebase Admin
- Cloud Firestore for profiles, subscriptions, applications, entitlements and audit events
- Redis-compatible REST store for opaque sessions and single-use authorization codes
- Stripe for checkout, subscriptions, Billing Portal and signed webhooks

The original subscription UI, Stripe helpers, pricing configuration, settings components and active `src/pages/api/` routes were retained where practical. The root-level legacy `api/` directory was excluded from the Account project.

## Requirements
Node.js 20+, npm, Firebase project with Email/Password enabled, Firebase Admin service account, shared Redis 6.2+ compatible REST store (atomic GETDEL required), Stripe account and webhook endpoint. The Greywolf API contract is not present in the supplied source and must be supplied before application JWT exchange can be enabled.

## Local setup
1. `cp .env.example .env.local` and fill values using a secret manager or local untracked file.
2. Set `ACCOUNT_PUBLIC_URL=http://localhost:3000` and `NEXT_PUBLIC_ACCOUNT_BASE_PATH=/account`.
3. Configure Firebase Identity Toolkit API key, Firebase Admin service-account values, and enable Email/Password in Firebase Authentication.
4. Configure Redis REST URL/token. It is mandatory; the application does not use an in-memory production session fallback.
5. Configure Stripe secret, webhook secret, publishable key and existing Stripe Price IDs. Only configured price IDs can be purchased.
6. `npm install`
7. `npm run dev` — open `http://localhost:3000/account`.

## Scripts
- `npm run dev` — development server
- `npm run build` — production build
- `npm start` — production server
- `npm test` — security primitive tests
- `npm run typecheck` — TypeScript checks for new server modules

## Security model
Firebase passwords are submitted to Account over HTTPS and passed to Firebase Authentication server-side. Firebase ID/refresh tokens remain in server-side Redis session records. Browser memory contains only a random opaque 256-bit session handle, sent in an Authorization header. No Account authentication cookie is set; no JWT is stored in localStorage, sessionStorage or IndexedDB. Refreshing the browser loses the handle and requires a new login. All protected APIs validate the handle and verify/refresh Firebase identity server-side.

Redis must be shared across all Account instances. Set Nginx to overwrite `X-Forwarded-For`; rate limiting uses the trusted proxy address. Use HTTPS end-to-end, restrictive CORS (same-origin by default), network ACLs for Redis/Firestore, and rotate service credentials.

## Deployment
Set `NEXT_PUBLIC_ACCOUNT_BASE_PATH` at build time (default `/account`), `ACCOUNT_PUBLIC_URL` to the public origin, then build and run `next start -p 3100`. Probe `/account/api/health` for runtime readiness. The health endpoint does not report secret values; Greywolf remains unimplemented even if its configuration placeholders are populated. See `deploy/nginx-account.conf`, `docs/MIGRATION.md`, `docs/API.md`, and `docs/DATA_MODEL.md`.

## External integration status
- **Firebase:** implemented through server-side REST and Admin verification; Firebase email action links must point to `${NEXT_PUBLIC_ACCOUNT_BASE_PATH}/firebase-action`.
- **Stripe:** existing product/price and customer mapping retained; webhook signature validation and idempotency receipts implemented. Configure webhook events and price IDs.
- **Greywolf:** isolated fail-closed adapter only. No endpoint, payload, credential protocol or JWT response format was present in the source ZIP. See `docs/GREYWOLF_INTEGRATION.md`.
- **Browndog:** credentials are not used or exposed by Account.
- **Whitefox:** not an authentication or signature-validation authority.

## Administrator bootstrap
Create `admins/{firebaseUid}` documents using a trusted Firebase Admin SDK/console process for designated operators. There is deliberately no public self-service admin promotion endpoint. Admin application registration accepts only a SHA-256 client-secret hash; generate and retain the raw secret in the target application's backend secret manager.

## Known integration work before production SSO
The Greywolf adapter must be implemented against its real contract. Generate each application client secret in that application's backend secret manager, store the raw value only there, and submit only its SHA-256 hash to the admin registration API. Account never returns or exposes the raw application secret. Configure entitlement grants for each application. Validate the target app's S2S exchange and its own session architecture before enabling user traffic.

## Source and migration
The original uploaded ZIP remains unchanged. Migration preserves Firebase UIDs, user documents, Stripe customer IDs and existing subscription records. See `docs/MIGRATION.md` before cutover.

## Third-party sign-in

Account supports server-side OAuth sign-in for Google, Facebook, Twitter/X and GitHub. Configure the corresponding client ID and secret in the server environment; only providers with both values configured are shown on the sign-in and sign-up pages. Register this callback URL with each provider:

`https://YOUR_ACCOUNT_HOST/account/api/auth/provider/callback`

The OAuth callback exchanges provider codes on the server, signs the identity into the existing Firebase Authentication project using the Firebase Identity Toolkit REST API, verifies the resulting Firebase ID token with Firebase Admin, and creates the same Redis-backed opaque Account session used by password sign-in. Provider access tokens and Firebase ID tokens are not returned to the browser. The popup sends only the opaque Account session handle to the opener using a same-origin `postMessage`.

Required server environment variables (configure only the providers you enable): `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`, `FACEBOOK_APP_ID` / `FACEBOOK_APP_SECRET`, `TWITTER_API_KEY` / `TWITTER_API_SECRET`, and `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET`. Twitter uses its OAuth 1.0a flow; the other providers use OAuth 2.0 authorization-code flows. Ensure the Account callback hostname is added to Firebase Authentication's authorized domains and that each provider's OAuth callback URL matches exactly.
