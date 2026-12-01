# Account API

All API paths are relative to the configured Next.js base path (default `/account`). Protected browser-to-Account requests send `Authorization: Bearer <opaque-memory-session-handle>`. The handle is not a JWT and must not be persisted. S2S endpoints require TLS.

## Authentication
- `POST /api/auth/register` — `{email,password,name?}`; creates Firebase identity, profile and verification email; returns opaque session handle.
- `POST /api/auth/login` — `{email,password}`; returns opaque session handle.
- `POST /api/auth/reset` — `{email}`; generic response prevents account enumeration.
- `POST /api/auth/action` — `{mode:'verifyEmail',oobCode}` or `{mode:'resetPassword',oobCode,password}`.
- `GET /api/auth/session` — validates session and returns minimal profile.
- `DELETE /api/auth/session` — revokes current opaque session.
- `GET/PATCH /api/auth/profile` — profile operations; PATCH accepts `name`, `displayName`, `preferences`, `email`, or `password`.
- `POST /api/auth/verify-email` — sends another Firebase verification email.

## Account and billing
- `GET /api/account/overview` — profile, subscription summary and entitlement records.
- `GET /api/applications` — returns enabled applications for which the user has a server-side entitlement.
- `POST /api/billing/checkout` — `{priceId}`; price must be in server configuration.
- `POST /api/billing/portal` — opens Stripe Billing Portal.
- `GET /api/billing/subscriptions` — returns current Stripe subscription, trial, renewal, cancellation and safe payment-method summary.
- Existing Stripe endpoints under `src/pages/api/` are retained where practical; webhook signature validation remains mandatory.

## Application SSO
- `POST /api/sso/authorize` — protected by Account session; `{applicationId,redirectUri}`; checks exact callback registration and entitlement; returns a 90-second single-use code.
- `POST /api/sso/exchange` — server-to-server only; `{code,applicationId,redirectUri}` and `Authorization: Bearer <application-client-secret>`; consumes the code atomically and rechecks entitlement. It returns the subject and a Greywolf-issued JWT only after the Greywolf adapter is completed. Today it fails closed because the Greywolf contract is missing.

Application registration and entitlement grants are admin-only. Generate the raw client secret outside Account (in the target application's secret manager), store it there, and send only its lowercase/uppercase-insensitive 64-character SHA-256 hex digest as `clientSecretHash` when creating or rotating an application. Account never returns the raw secret:
- `GET/POST/PATCH /api/admin/applications`
- `POST /api/admin/entitlements`
- `POST /api/entitlements/check` — server-to-server entitlement decision using a registered application secret.
- `GET /api/health` — runtime configuration and shared Redis readiness probe; Greywolf implementation status is reported separately.

## Status/error conventions
401 means missing/expired/revoked session or invalid client; 403 means entitlement/admin policy denied; 400 means invalid request/code/redirect; 409 means a webhook event is currently processing; 429 means rate limited; 503 means an unavailable dependency. Never log Authorization headers, passwords, codes, Firebase tokens, Stripe secrets, or Greywolf credentials.
