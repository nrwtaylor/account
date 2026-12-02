# Google sign-in

The original subscription-site actively enabled only Google on its auth page
(`providers={['google']}`). Account follows that active configuration.

No separate Google OAuth client ID or client secret is required in Account's
`.env.local`. It reuses the existing Firebase web configuration already used
by the project:

- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`

Before deploying:

1. In Firebase Console, select the same Firebase project used by subscription-site.
2. Open Authentication -> Sign-in method and enable Google.
3. Add the Account hostname to Authentication -> Settings -> Authorized domains.
4. Make sure the Google provider is configured in that Firebase project.
5. Rebuild and restart Account.

The browser opens Firebase's Google popup using in-memory persistence. It sends
the short-lived Google OAuth access token immediately to Account's
`/api/auth/provider/firebase` endpoint. Account exchanges it with Firebase
Identity Toolkit, verifies the resulting Firebase ID token with Firebase Admin,
and creates the existing opaque Redis-backed Account session. Firebase ID and
refresh tokens remain server-side; they are not returned to the browser or
persisted in browser storage. The Google access token is used transiently in
JavaScript memory and is cleared when the popup flow completes.

Only Google is enabled because that is the provider enabled by the original
subscription-site auth page. Facebook and Twitter appeared only in commented-out
page configurations; GitHub was present in the provider utility but was not
enabled on the active page. They are not exposed as buttons in this change.
