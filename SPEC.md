# PROJECT: ACCOUNT
## Full Application Evolution and Build Specification

You are a senior full-stack architect and engineer. Your task is to evolve the supplied `subscription-site` codebase into a production-ready central application called **Account**.

This is an evolution of an existing application, not a greenfield rebuild.

You must inspect the supplied ZIP file, understand its existing structure and functionality, and use it as the foundation for the new application.

Do not simply generate a new login page or a generic account dashboard. Account is intended to become the central identity, profile, subscription, billing, and application-access platform for a wider ecosystem of independently deployed applications.

---

# 1. EXISTING CODEBASE

The supplied ZIP contains an existing Next.js application.

### Existing technology stack

- Next.js 14
- React 19
- Material UI 7
- Firebase Authentication
- Firebase Admin
- Cloud Firestore
- Stripe
- Stripe.js
- React Query
- Axios
- Nodemailer
- Mailchimp
- Google Analytics

The existing package is named `subscription-site`.

The existing application uses:

- `src/pages/` for Next.js pages.
- `src/pages/api/` for Next.js API endpoints.
- `src/components/` for reusable UI components.
- `src/util/` for authentication, Firebase, database, Stripe, pricing, analytics, and other utilities.
- `src/pages/auth/[type].js` for authentication routes.
- `src/pages/settings/[section].js` for account settings.
- `src/pages/purchase/[plan].js` for purchase flows.
- `src/pages/api/` for Stripe and other backend endpoints.

The existing Firebase authentication implementation is primarily in:

- `src/util/auth.js`
- `src/util/firebase.js`
- `src/util/db.js`

The existing Stripe implementation is spread across:

- `src/util/stripe.js`
- `src/util/StripeContext.js`
- `src/util/StripeSubscriptionContext.js`
- `src/pages/api/`
- Subscription and pricing components.

The existing Next.js configuration uses:

`basePath: '/subscriptions'`

The new application should be called Account and use a configurable deployment base path, defaulting to `/account`.

### Important source-code instructions

1. Preserve and reuse existing working components and functionality wherever practical.
2. Do not discard the existing Stripe implementation and replace it with a simplified example.
3. Do not remove existing Firebase user/profile functionality without replacing it.
4. Review the existing Firestore data model and security rules before changing the data structure.
5. Review all existing API routes before changing their contracts.
6. Do not assume that every component in the original application is relevant to the new Account interface. Reuse appropriate components and remove or de-emphasize unrelated product-specific UI.
7. Preserve useful existing styling, Material UI configuration, themes, and shared components.
8. Do not copy the original `.env` file or expose any credentials.
9. Create a new `.env.example` containing variable names and descriptions, but no actual secret values.

**Important distinction about the source folders:**

The root-level `api/` directory is legacy code and must be excluded from the new Account application. Do not use it as the implementation of the new authentication architecture.

The `src/pages/api/` directory is different: it contains Next.js API routes that are part of the existing application. Inspect these routes and preserve or refactor the active Stripe and other functionality as appropriate.

---

# 2. PRODUCT PURPOSE

Account is the central application through which users manage their relationship with the wider application ecosystem.

It must provide:

1. User registration.
2. User sign-in and sign-out.
3. Password recovery and password changes.
4. Email verification.
5. User profile management.
6. Subscription management.
7. Stripe billing and payment management.
8. Application entitlements.
9. Application access management.
10. Central authentication handoff to other applications.
11. Integration with Greywolf for application JWT issuance.

Account must be designed to support multiple independent applications.

Examples include independently deployed React and Next.js applications that should not need to implement their own independent registration and identity systems.

Account is the central identity and account-management experience.

---

# 3. EXISTING AUTHENTICATION AND SERVICE ARCHITECTURE

The wider platform contains the following services.

### Firebase

Firebase Authentication is the identity provider.

It handles:

- Email/password authentication.
- User registration.
- Password recovery.
- Password changes.
- Email verification.
- Authentication identity.

Account must continue to use Firebase as the identity provider.

Do not create a separate local database of user passwords.

Do not store passwords in Firestore or in Account's own database.

### Greywolf

Greywolf is the JWT authority and issuer.

It is responsible for issuing the platform's application JWTs.

Greywolf holds the JWT signing secret.

Account must integrate with Greywolf through a clearly defined server-side integration layer.

Do not put the Greywolf signing secret in Account's frontend or expose it to browser JavaScript.

Do not invent Greywolf API endpoints, payloads, authentication mechanisms, or response formats.

First inspect the supplied source for documented integration details. If the actual Greywolf API contract is not present, create a clearly isolated adapter with configuration placeholders and document the exact information required to complete the integration.

The integration must fail closed if Greywolf is unavailable or not configured.

### Browndog

Browndog is a backend/data service.

It also has the JWT and signing secret required for its existing validation responsibilities.

Account must not expose Browndog credentials to the browser.

### Whitefox

Whitefox is explicitly a non-authenticated endpoint.

It Base64-decodes the JWT payload and reads the `exp` value to inspect token expiry.

It does not authenticate users and does not validate JWT signatures.

Do not redesign Whitefox as an authentication authority or describe it as a JWT validation service.

### Nginx

Nginx routes traffic to the independently deployed applications and services.

Account must be deployable behind Nginx using a configurable base path or domain.

Do not assume Account must be deployed at the root of a domain.

---

# 4. AUTHENTICATION REQUIREMENTS

Build a complete authentication experience using Firebase as the identity provider.

Required features:

- Email/password registration.
- Email/password login.
- Logout.
- Password reset request.
- Password reset completion.
- Email verification.
- Resend verification email.
- Authentication error handling.
- Account status handling.
- Session expiration handling.
- Protected account pages.
- Authentication loading states.
- Clear feedback for invalid credentials and other Firebase errors.

Preserve useful functionality from the existing `src/util/auth.js`, but refactor the implementation where necessary to meet the new security architecture.

## Critical browser security requirements

The application must not use browser cookies for application authentication or session management.

The application must not expose Greywolf JWTs to browser JavaScript.

The application must not store application JWTs in:

- Local storage.
- Session storage.
- IndexedDB.
- Browser-accessible persistent state.

The preferred architecture is:

1. Browser communicates with Account over HTTPS.
2. Account backend communicates with Firebase using an appropriate server-side authentication flow.
3. Account backend verifies Firebase identity.
4. Account backend communicates with Greywolf when an application JWT is required.
5. Greywolf-issued JWTs remain server-side.
6. Account returns only the minimum information needed by the browser.

Do not assume that the existing Firebase browser SDK automatically meets these requirements.

The existing Firebase client SDK authentication flow exposes Firebase authentication tokens to the browser runtime. If strict browser-side JWT exclusion is required, evaluate and implement a server-side Firebase authentication flow instead.

Use Firebase's supported authentication interfaces and Firebase Admin for server-side verification where appropriate.

Do not silently claim that the strict no-browser-JWT requirement is met while retaining a browser Firebase ID-token flow.

## No-cookie session design

Because browser cookies are prohibited, use a server-managed session architecture.

The browser may hold a cryptographically random opaque session handle in JavaScript memory only.

The handle:

- Must not be a JWT.
- Must not be persisted in browser storage.
- Must not be placed in a URL.
- Must be sent over HTTPS in an Authorization header.
- Must be revocable.
- Must have a defined expiry.
- Must be associated with a server-side session record.

The server must validate the session handle on every protected request.

Use a shared server-side store suitable for multiple application instances.

If Redis or another session store is required, document the dependency and provide a clean storage adapter.

Do not create a fake in-memory production session store.

Because the session handle is memory-only, a browser refresh may require the user to authenticate again or complete a new central authentication handoff. Document this behavior honestly.

---

# 5. CENTRAL AUTHENTICATION AND SSO

Account must become the common authentication entry point for independent applications.

A target application might be:

- A React SPA.
- A Next.js application.
- Another independently deployed web application.

The target application should redirect an unauthenticated user to Account.

Example conceptual flow:

1. User opens an application.
2. The application determines that the user is not authenticated.
3. The application redirects the user to Account.
4. Account authenticates the user.
5. Account checks whether the user is entitled to access the requested application.
6. Account creates a short-lived, single-use authorization code.
7. Account redirects the browser to the registered target application's callback URL.
8. The target application's backend exchanges the authorization code with Account through a server-to-server request.
9. Account validates the code, target application, redirect URI, expiry, and single-use status.
10. Account returns the agreed server-side authentication result.
11. The target application establishes its own server-side session.
12. The browser receives only the target application's permitted session handle.

## Authorization code requirements

The authorization code must:

- Be cryptographically random.
- Be short-lived.
- Be single-use.
- Be stored server-side.
- Be bound to a registered application.
- Be bound to an exact registered callback URL.
- Be invalidated immediately after successful exchange.
- Not contain a JWT or user credentials.
- Not expose sensitive account information.

The code exchange must happen server-to-server.

Never put the Greywolf JWT in the browser redirect URL.

Never return the Greywolf JWT to browser JavaScript.

## Application registration

Create an application registry.

Each application should have:

- Application ID.
- Display name.
- Description.
- Application domain.
- Registered callback URLs.
- Allowed logout URLs where applicable.
- Enabled/disabled status.
- Entitlement requirements.
- Integration credentials or server-to-server authentication configuration.

Callback URLs must be explicitly registered and validated.

Do not allow arbitrary redirect URLs.

Build the architecture so that new applications can be registered without changing the core authentication logic.

---

# 6. USER PROFILE AND ACCOUNT MANAGEMENT

Create a complete account-management experience.

Users should be able to:

- View their profile.
- Edit their name.
- Edit their display name.
- View their email address.
- Change their email address through Firebase's supported process.
- Change their password.
- View email verification status.
- Manage communication preferences.
- View account creation information.
- Sign out.
- View their subscriptions.
- View their application access.

Reuse the existing Firestore user model where practical.

Before changing the user document structure, inspect the existing implementation in `src/util/db.js` and the supplied Firestore rules.

Create a documented user profile schema.

Separate identity information from subscription and entitlement information.

Do not store sensitive authentication credentials in user documents.

---

# 7. STRIPE AND SUBSCRIPTION MANAGEMENT

The existing application already includes Stripe functionality.

Preserve and evolve it.

Do not replace the current implementation with a mock subscription system.

Inspect and understand:

- Existing Stripe utilities.
- Existing Stripe contexts.
- Existing pricing components.
- Existing purchase pages.
- Existing checkout-session API.
- Existing billing-session API.
- Existing Stripe webhook handling.
- Existing subscription API routes.
- Existing Firestore subscription data.

Account must provide:

### Subscription overview

- Current subscription.
- Subscription status.
- Product and plan.
- Billing interval.
- Renewal date.
- Trial status, if applicable.
- Cancellation status.
- Relevant payment information.

### Subscription actions

- Start a subscription.
- Upgrade a subscription.
- Downgrade a subscription where supported.
- Cancel a subscription.
- Reactivate a subscription where supported.
- Open Stripe billing portal.
- View available subscription plans.

### Stripe requirements

- Stripe secret keys remain server-side.
- Stripe webhook signatures must be verified.
- Webhook processing must be idempotent.
- Subscription status must be updated from trusted Stripe events.
- Do not rely on frontend state to determine whether a user has paid.
- Do not grant entitlements based solely on a successful browser redirect.
- Use the Stripe customer ID to associate billing records with the correct Firebase user.
- Preserve existing Stripe product and price configuration.

Do not invent Stripe product IDs or prices.

Use environment variables for configuration.

---

# 8. ENTITLEMENTS AND APPLICATION ACCESS

Account must become the central place where application access is determined.

Create an entitlement model that connects:

- Users.
- Applications.
- Products.
- Plans.
- Subscriptions.
- Permissions.

A user may have access to one application, several applications, or the entire application ecosystem.

Access should be determined by server-side entitlement evaluation.

Example conceptual model:

User
  ├── Identity
  ├── Profile
  ├── Subscriptions
  └── Entitlements
        ├── Application A
        ├── Application B
        └── Application C

The system must support:

- Free access.
- Paid access.
- Trial access.
- Expired subscriptions.
- Cancelled subscriptions.
- Suspended access.
- Administrative grants.
- Multiple products and plans.
- Multiple applications.
- Future entitlement types.

Create a central entitlement service.

Other applications should be able to request an access decision through a server-to-server integration.

Never trust a frontend entitlement flag as the final access-control decision.

---

# 9. USER INTERFACE AND EXPERIENCE

Evolve the existing subscription-site design into a clean, modern Account application.

Reuse the existing Material UI configuration and shared components where appropriate.

The interface should feel like a central account portal, not a marketing website.

## Main navigation

Create a clear account navigation system:

- Overview
- Profile
- Security
- Subscriptions
- Billing
- Applications
- Preferences

## Account overview

The main dashboard should show:

- User profile summary.
- Email verification status.
- Current subscription.
- Subscription status.
- Available applications.
- Application access status.
- Important account notifications.
- Relevant account actions.

## Applications page

Show the applications available to the user.

For each application display:

- Application name.
- Description.
- Access status.
- Relevant subscription or entitlement.
- Open application action.

Do not display applications the user is not entitled to use as though access is granted.

## Responsive design

The interface must work on:

- Desktop.
- Tablet.
- Mobile.

Use accessible components and clear form validation.

Include loading, empty, success, and error states.

---

# 10. API AND BACKEND STRUCTURE

Keep the backend modular.

Create clear service boundaries for:

- Firebase authentication.
- User profiles.
- Greywolf integration.
- Application registration.
- Authorization code issuance.
- Authorization code exchange.
- Session management.
- Entitlements.
- Stripe customers.
- Stripe subscriptions.
- Stripe webhooks.

Use server-side validation for all security-sensitive operations.

Protect against:

- Open redirects.
- Authorization code replay.
- Brute-force login attempts.
- Session fixation.
- Cross-site request forgery where relevant to the chosen architecture.
- Rate-limit abuse.
- Unauthorized entitlement changes.
- Stripe webhook replay.
- Unauthorized application registration.
- Credential leakage.

Implement structured logging without logging passwords, tokens, authorization codes, private keys, or payment secrets.

---

# 11. DATA MODEL

Review the existing Firestore data model before implementing changes.

Propose and document a structure that supports:

### Users

Identity-linked user profile and account preferences.

### Applications

Registered applications, callback URLs, and integration configuration.

### Subscriptions

Stripe customer and subscription references, product, price, and status.

### Entitlements

User-to-application access grants and their source.

### Authorization codes

Short-lived, single-use application handoff records.

### Sessions

Server-side session records, expiry, revocation, and associated user.

### Audit events

Security-relevant account and application events.

Use appropriate indexes, access rules, and server-side permissions.

Do not expose internal authorization-code or session records to browser-readable Firestore collections.

---

# 12. CONFIGURATION AND ENVIRONMENT VARIABLES

Create a complete `.env.example`.

Include clearly named placeholders for:

- Firebase public project configuration where required.
- Firebase Admin service-account configuration.
- Firebase Authentication server-side configuration.
- Stripe publishable key.
- Stripe secret key.
- Stripe webhook secret.
- Stripe price IDs.
- Greywolf base URL.
- Greywolf server-to-server credentials.
- Session store URL.
- Account public URL.
- Account base path.
- Application registration configuration.
- Email delivery configuration.
- Optional analytics configuration.

Do not include real secrets.

Do not copy the original `.env`.

Validate required environment variables at startup and provide useful errors for missing configuration.

---

# 13. GREYWOLF INTEGRATION ADAPTER

Create a dedicated Greywolf integration module.

The module should isolate all communication with Greywolf.

Do not scatter Greywolf-specific HTTP requests throughout the application.

The adapter should support the future implementation of:

- Server-to-server authentication.
- JWT issuance.
- User identity mapping.
- Application identity mapping.
- Entitlement or scope information, if supported by Greywolf.
- Error handling.
- Timeout handling.
- Retry policy where safe.

The actual Greywolf API contract has not been supplied.

Therefore:

- Do not invent an endpoint.
- Do not invent a signing algorithm.
- Do not invent a request payload.
- Do not invent a response format.
- Do not create a fake successful integration.
- Use a typed interface and a clearly marked unconfigured adapter.
- Fail closed when issuance is requested but the adapter is not configured.

Document the exact Greywolf information required to complete the integration.

---

# 14. MIGRATION AND BACKWARDS COMPATIBILITY

The existing application is currently deployed using the `/subscriptions` base path.

The new Account application should support a configurable base path.

Default:

`/account`

Use an environment-driven configuration so that Nginx routing can be changed without hardcoding the path throughout the application.

Review existing authentication and subscription routes before changing them.

Preserve existing Stripe webhook behavior and any required external API contracts.

Provide a migration guide covering:

- Existing Firebase users.
- Existing Firestore user documents.
- Existing Stripe customers.
- Existing subscriptions.
- Existing Stripe webhook configuration.
- Existing application URLs.
- Existing Nginx routing.
- Existing environment variables.

Do not delete or overwrite existing production data.

The original ZIP must remain unchanged.

---

# 15. TESTING AND QUALITY REQUIREMENTS

Add tests for:

### Authentication

- Registration.
- Login.
- Logout.
- Password reset.
- Email verification.
- Invalid credentials.
- Expired authentication state.

### Application handoff

- Valid authorization code.
- Expired authorization code.
- Reused authorization code.
- Incorrect application ID.
- Incorrect callback URL.
- Invalid server-to-server exchange.
- Unregistered application.
- Disabled application.

### Sessions

- Valid session.
- Expired session.
- Revoked session.
- Unknown session.
- Session handle is not a JWT.
- Session handle is not persisted in browser storage.

### Entitlements

- Active subscription.
- Expired subscription.
- Cancelled subscription.
- Free access.
- Administrative grant.
- No entitlement.
- Disabled application.

### Stripe

- Checkout session creation.
- Billing portal session creation.
- Webhook signature validation.
- Duplicate webhook handling.
- Subscription status updates.

### Security

Verify that:

- No Greywolf secret is exposed to browser code.
- No Stripe secret is exposed to browser code.
- No application JWT is stored in browser storage.
- No authentication cookies are created.
- No sensitive tokens appear in URLs.
- Authorization codes are single-use.
- Callback URLs are strictly validated.
- Entitlements are checked server-side.

Run the project build and tests.

Fix all errors introduced by the implementation.

Do not claim a test passed unless it was actually executed.

---

# 16. DELIVERABLES

Produce a complete, runnable Account application.

Deliver:

1. Updated Next.js source code.
2. Account branding and navigation.
3. Authentication and account-management UI.
4. Profile-management functionality.
5. Stripe subscription and billing functionality.
6. Entitlement management.
7. Application registry.
8. Central authorization-code handoff architecture.
9. Server-side session architecture.
10. Greywolf adapter.
11. API documentation.
12. Data-model documentation.
13. `.env.example`.
14. Nginx deployment example.
15. Migration guide.
16. README with installation and deployment instructions.
17. Tests for the implemented functionality.

Keep the project organized and maintainable.

Use TypeScript for new security-sensitive modules where practical, without requiring an unnecessary full rewrite of the existing JavaScript codebase.

---

# 17. IMPLEMENTATION APPROACH

Work in phases, but do not stop after producing a plan.

### Phase 1 — Inspect

Inspect the entire ZIP.

Map existing authentication, profile, database, pricing, Stripe, API, and UI functionality.

Identify which components can be reused.

Identify security issues and incompatible assumptions.

### Phase 2 — Establish Account

Rename and reconfigure the application as Account.

Create the new account navigation and dashboard.

Preserve existing subscription functionality.

### Phase 3 — Authentication

Refactor Firebase authentication to support the required server-side security model.

Implement registration, login, password reset, email verification, and logout.

### Phase 4 — Profiles and subscriptions

Implement profile management and migrate the existing subscription and billing experience into Account.

### Phase 5 — Entitlements

Implement the central entitlement model and server-side access checks.

### Phase 6 — Application integration

Implement application registration and the authorization-code handoff.

### Phase 7 — Greywolf

Implement the isolated Greywolf adapter.

Complete the actual integration only when its real API contract and credentials are available.

### Phase 8 — Testing and deployment

Test the application, document deployment, and prepare the Nginx configuration.

---

# FINAL INSTRUCTIONS

The objective is a real application, not a prototype or architecture presentation.

Make sensible implementation decisions based on the supplied source code.

Preserve existing functionality wherever possible.

Do not fabricate integrations or successful API responses.

Do not introduce browser cookies.

Do not expose Greywolf JWTs to browser JavaScript.

Do not store passwords locally.

Do not copy secrets from the supplied ZIP.

Do not use the legacy root-level `api/` directory as the basis of the new architecture.

Do inspect and preserve the active Next.js API routes under `src/pages/api/`.

If a requirement cannot be completed because an external service contract or credential is missing, implement the safe interface, clearly document the missing dependency, and continue building the rest of the application.

**The final result must be a separately deployable application named Account, evolved from the supplied subscription-site codebase, ready for integration into the wider application ecosystem.**
