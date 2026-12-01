# Account data model

Existing `/users/{firebaseUid}` documents are retained as the compatibility anchor. Identity remains in Firebase Authentication; Firestore never stores passwords, Firebase refresh tokens, opaque session handles, Greywolf JWTs, or application credentials.

## Collections

- `users/{uid}` — profile/preferences only: `email`, `name`, `displayName`, `createdAt`, `updatedAt`, `preferences`. Legacy Stripe fields (`stripeCustomerId`, `stripeSubscriptionId`, `stripePriceId`, `stripeSubscriptionStatus`) remain readable by trusted server code during migration; new subscription truth lives in `subscriptions`.
- `applications/{applicationId}` — display metadata, `domain`, exact `callbackUrls`, optional `logoutUrls`, `requiredEntitlements`, `requiredPriceIds`, `enabled`, and server-only `clientSecretHash`. Never return the secret hash.
- `subscriptions/{stripeSubscriptionId}` — `userId`, Stripe subscription/customer references, product/price IDs, status, period timestamps, cancellation flags and webhook timestamps. Written only by trusted Stripe webhook/server code.
- `entitlements/{grantId}` — `userId`, `applicationId`, entitlement key, `status`, `source` (`subscription`, `free`, `trial`, `admin`), optional `expiresAt`, provenance and audit fields.
- `stripeWebhookEvents/{eventId}` — idempotency receipt and processing status.
- `auditEvents/{eventId}` — security events and actor/subject references; never include credentials or tokens.
- `sessions` and `authorizationCodes` are represented in Redis, not browser-readable Firestore collections. Keys contain SHA-256 digests of random opaque handles/codes. Session values hold Firebase token material server-side only; TTL and explicit revocation are enforced by Redis.

## Legacy compatibility

Existing user docs and subscription records are not deleted. Stripe customer IDs are preserved and mapped to Firebase UIDs through existing `users/{uid}.stripeCustomerId`. During migration, the entitlement evaluator supports an explicit `legacyStripeAccess` application flag for products whose entitlement mapping has not yet been migrated. Do not enable it by default.
