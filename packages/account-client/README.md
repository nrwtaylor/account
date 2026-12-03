# account-client

For any React or Next app served from the **same origin** as Account. No Firebase, no config, no auth pages.
It embeds Account's hidden `/account/bridge` iframe and talks to it with `postMessage`.

Install: copy this folder into your app, or `npm i ../account/packages/account-client`. Plain ESM, no build step
(Next: add `transpilePackages: ["account-client"]` if you install it as a local link).

## React / Next
```jsx
import { AccountProvider, useAccount, RequireAccount } from "account-client/react";

// _app.js
<AccountProvider accountUrl="/account"><Component {...pageProps} /></AccountProvider>

// anywhere
const { status, user, signOut, fetch: authFetch } = useAccount();   // status: loading | signedIn | signedOut | error
const res = await authFetch("/api/greywolf/getSubscriptions", { method: "POST", body: JSON.stringify({}) });

// protect a page: signed-out visitors go to Account's sign-in and come back
<RequireAccount fallback={<p>Loading…</p>}>...</RequireAccount>
```

## Plain JS
```js
import { createAccountClient } from "account-client";
const account = createAccountClient({ accountUrl: "/account" });
const user = await account.ready;            // { uid, email, emailVerified, name, providers } or null
const token = await account.getToken();      // Firebase ID token, in memory only, refreshed by Account
await account.fetch(url, init);              // adds Authorization: Bearer <token>, retries once on 401
account.onChange((user) => {});  account.signIn({ next: "/back/here" });  await account.signOut();
```

## Requirements in your app
- Same origin as Account (the kit refuses otherwise).
- If your app sets a Content-Security-Policy, allow `frame-src 'self'`.
- Call greywolf exactly as subscription-site does (`user: uid` in the body, `Authorization: Bearer <token>`).
