# Using Account from another React / Next app (same domain)

Register the app in `config/apps.json` (hash the secret with `npm run hash-secret -- <secret>`):

```json
[{ "id": "reports", "name": "Reports", "redirectUris": ["https://example.com/reports/auth/callback"],
   "requireVerifiedEmail": true, "clientSecretHash": "<sha256 hex>" }]
```

## 1. Send the user to Account
```js
const state = crypto.randomUUID();                  // keep it (e.g. in your own server session) to check on return
window.location.href = "/account/sso?" + new URLSearchParams({
  applicationId: "reports", redirectUri: "https://example.com/reports/auth/callback", state });
```
Account signs the user in (they type credentials there; nothing is stored in the browser) and redirects to
`redirectUri?code=...&state=...`. The code is single-use and valid for 90 seconds.

## 2. Exchange the code on YOUR server (never in browser code)
```js
// Next.js route handler for /reports/auth/callback
const r = await fetch("http://127.0.0.1/account/api/sso/exchange", {
  method: "POST",
  headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.ACCOUNT_CLIENT_SECRET}` },
  body: JSON.stringify({ code, applicationId: "reports", redirectUri: "https://example.com/reports/auth/callback" }),
});
const { uid, email, emailVerified, name } = await r.json();   // identity only
```
Check `state` matches, then create your own app session from `uid`. Account never returns Firebase tokens to apps.

If the app is registered with `"issueAccessToken": true`, the response also has `accessToken` and `expiresAt`: a 15-minute
greywolf user token (HS256, `typ: "user"`, `id` = uid) that greywolf and browndog accept. There is no refresh path yet.

Notes: Account's own session is memory-only, so each visit to `/account/sso` after a full page load asks for credentials.
