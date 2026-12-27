# Cloud Library and Google Sign-In

ClankRecap uses Better Auth with its built-in Cloudflare D1 adapter and Google OAuth. Production hosting remains Cloudflare Workers; the public origin is `https://clank-recap.vercel.app`.

## Database

The D1 database is `clankrecap-library` (binding `DB`). Apply `migrations/0001_cloud_library.sql` once to the currently empty D1 database. It creates Better Auth's `user`, `session`, `account`, and `verification` tables plus `library_items`, which references the authenticated `user(id)`.

Do not apply this migration to a database that already contains tables with these names without reviewing the schema first.

## Google OAuth setup

Create an OAuth 2.0 Client ID in Google Cloud Console:
- Application type: Web application
- Authorized JavaScript origin: `https://clank-recap.vercel.app`
- Authorized redirect URI: `https://clank-recap.vercel.app/api/auth/callback/google`

Keep the client secret private. Configure these as **Worker secrets**, not public variables:
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `BETTER_AUTH_SECRET` (a unique random secret, at least 32 bytes)

The auth server uses `https://clank-recap.vercel.app` as its canonical URL and trusts that origin plus the Cloudflare Worker origin. Do not put any secret in GitHub source, browser code, screenshots, or chat.

## Activation order

1. Apply the D1 migration.
2. Add the three secrets to the Cloudflare Worker `clankrecap` (Production environment).
3. Deploy the latest `main` branch.
4. Verify `/api/auth/status` reports configured, then test Google sign-in and sign-out.
5. Only after login works, enable owner-scoped Library read/write endpoints. Every query must use the user ID from a server-verified session, never an ID supplied by the browser.

## Security and current limits

- Better Auth handles OAuth state, PKCE where applicable, secure session cookies, and session verification.
- Google client credentials and session signing secret are server-only Worker secrets.
- D1 session and account records are private server-side data.
- Local browser Library/history remains the active storage until authenticated cloud endpoints are separately implemented and tested.
- Do not expose a generic D1 endpoint or claim cloud sync is active before the activation order is complete.
- Google OAuth callback URL must match exactly. If using Google OAuth consent screen in Testing mode, add the intended test Google accounts there.
