# Build and verification

1. Use Node.js 20 or later.
2. Copy `.env.example` to an untracked `.env.local` and configure Firebase Admin, Firebase Authentication, shared Redis REST, Stripe and Account public URL values.
3. Install dependencies with `npm install`.
4. Run `npm test`.
5. Run `npm run typecheck`.
6. Run `npm run build`.
7. Deploy `next start -p 3100` behind Nginx using `deploy/nginx-account.conf`.
8. Verify `/account/api/health` reports `ready`.

A clean build directory can be produced by removing `.next` before `npm run build`. Do not deploy with an in-memory session store. Greywolf SSO token exchange remains disabled until its actual contract is supplied.
