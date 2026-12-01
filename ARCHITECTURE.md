# Account architecture

Account is the central identity and account-management application. It remains a Next.js 14 Pages Router application and is configured for `/account` by default through `NEXT_PUBLIC_ACCOUNT_BASE_PATH`.

## Trust boundaries

- Browser: email/password forms, profile UI and a memory-only opaque session handle. Requests use `Authorization: Bearer` and `credentials: omit`.
- Firebase Authentication: sole identity/password authority, accessed by Account server-side through Identity Toolkit REST.
- Firebase Admin: verifies ID tokens and performs trusted profile operations.
- Redis 6.2+: shared, production session/code/rate-limit store. No in-memory production fallback.
- Firestore: user profile, application registry, subscription mirrors, entitlement grants, webhook receipts and audit events. Security rules deny browser writes to trusted collections.
- Stripe: checkout, customer portal, subscription truth and signed webhook events.
- Greywolf: isolated, fail-closed token issuer adapter. Its real API contract was not included in the source.
- Target application: exchanges a single-use code server-to-server and owns its own application session.

## Request flows

### Account login
1. Browser submits email/password over HTTPS to Account.
2. Account calls Firebase Identity Toolkit from the server.
3. Account verifies the returned Firebase ID token with Firebase Admin.
4. Account stores Firebase ID/refresh tokens in Redis and returns a random 256-bit opaque handle.
5. Browser retains only that handle in JavaScript memory. Refreshing the page loses it.
6. Every protected API request validates the handle, retrieves the session and verifies/refreshes Firebase identity.

### Application SSO
1. Target app redirects to `/account/auth/signin` with `applicationId`, registered `redirectUri`, and its own random `state`.
2. Account authenticates and checks verified email, app status and entitlement.
3. Account stores a 90-second authorization code in Redis, keyed by its SHA-256 digest.
4. Account redirects to the exact registered callback with `code` and the original `state`.
5. Target backend exchanges the code with Account using its own server-side application secret.
6. Account atomically consumes the code using Redis `GETDEL`, checks app/callback binding, and rechecks entitlement.
7. Account calls Greywolf only after the real API contract is implemented. Today this step fails closed.

### Stripe
Stripe checkout and Billing Portal sessions are created server-side. Stripe webhook signatures are checked against the raw request body. Event IDs are claimed transactionally in Firestore and subscription mirrors are upserted by Stripe subscription ID. Entitlements are evaluated from trusted subscription/grant records, never from checkout redirects.

## Data and deployment

See `docs/DATA_MODEL.md`, `docs/API.md`, `docs/GREYWOLF_INTEGRATION.md`, `docs/MIGRATION.md`, and `deploy/nginx-account.conf`.
