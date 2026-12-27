# Clerk Email OTP and Cloud Library

ClankRecap uses Clerk for passwordless email verification-code sign-in. Production hosting remains Cloudflare Workers; the public origin is `https://clank-recap.vercel.app`.

## Clerk application setup

Create a Clerk application in the Clerk Dashboard. Under **User & authentication**, configure:

- Require email address: enabled.
- Verify at sign-up: enabled, using **Email verification code**.
- Sign-in with email: enabled, using **Email verification code**.
- Password authentication: disabled if you want OTP-only access.
- Google and other social providers: optional; they are not needed for this flow.

The Clerk prebuilt sign-in component follows these dashboard settings. Clerk's prebuilt flow has a 30-second resend cooldown; the current code remains valid for 10 minutes.

## Cloudflare Worker configuration

In the Cloudflare dashboard, open Worker `clankrecap` → Settings → Variables and Secrets. Add:

- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` — Clerk Publishable Key (public identifier; supplied to the browser through the server-rendered provider).
- `CLERK_SECRET_KEY` — Clerk Secret Key (mark as a **Secret**; server-only).

Use the Production environment. Do not paste the Secret Key into GitHub source, browser code, screenshots, or chat. Keep the Vercel hostname `https://clank-recap.vercel.app` as the public app origin and add it to the Clerk application's allowed domains/origins where the dashboard requests them.

## D1 and Cloud Library

The D1 database is `clankrecap-library` (binding `DB`). The schema in `migrations/0001_cloud_library.sql` stores the Clerk user ID in `library_items.owner_id`; it deliberately does not create local password, OAuth, or session tables. Apply this migration only after reviewing the current D1 schema.

Cloud Library sync is **not enabled yet**. The current browser Library/history remains local storage until authenticated server endpoints are implemented and verified. When those endpoints are added, they must validate the Clerk session server-side and derive `owner_id` only from the verified Clerk user ID. Never trust an owner ID sent by the browser.

## Activation and verification

1. Create the Clerk app and set the email OTP options above.
2. Add both keys to the Cloudflare Worker.
3. Deploy the app to Cloudflare.
4. Open `/login`, enter an email address, receive the code, and complete sign-in.
5. Confirm the account control shows the signed-in user and that sign-out works.
6. Only after server-side session verification is implemented should Cloud Library API routes be enabled.

## Security notes

- The publishable key is designed to be public; the secret key must remain server-side.
- Email verification codes are delivered and verified by Clerk.
- Do not expose a generic D1 endpoint.
- Do not claim cross-device Cloud Library sync is active until authenticated read/write endpoints have been tested.
