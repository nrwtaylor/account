# Greywolf integration — contract required

The source ZIP contains no documented Greywolf endpoint, request/response schema, authentication scheme, signing algorithm, key rotation process, or error contract. Account therefore does not call a guessed endpoint and does not mint JWTs. `src/server/greywolf.ts` is an isolated fail-closed adapter.

To complete integration, the Greywolf owner must provide:
1. Base URL per environment and TLS/network requirements.
2. Exact server-to-server authentication method and credential provisioning/rotation procedure.
3. JWT issuance endpoint and HTTP method.
4. Request schema: immutable subject identifier, application identifier, audience, scopes/entitlements, issuer, and any required claims.
5. Response schema: token field, expiry representation, token type, and error body.
6. Signing algorithm, key identifier (`kid`), public-key/JWKS distribution and rotation/revocation behavior.
7. Token lifetime and clock-skew rules.
8. Idempotency/retry guidance and rate limits.
9. How Greywolf maps Firebase UID to platform subject and application registrations.
10. Whether Greywolf supports entitlement/scope claims or expects Account to enforce them separately.

Until these details are supplied, SSO code creation may be used for integration testing but token exchange returns `issuer_unavailable`. No fake JWT or successful issuance response is generated. Browndog credentials remain separate and server-side; Whitefox remains a non-authenticated Base64 payload-expiry inspector and is not treated as a signature validator.
