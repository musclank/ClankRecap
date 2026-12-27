# Cloud Library provisioning

This is the staged Cloudflare D1 foundation for ClankRecap. It is deliberately **not wired into production yet**.

## Why it is gated

The current application has browser-local history and no authenticated user identity. A shared D1 endpoint without authentication would expose one visitor's private recaps to another. Do not add a public read/write API or a predictable browser ID as an authorization substitute.

## Planned architecture

- **D1**: user-owned recap metadata and structured recap JSON.
- **R2**: optional source uploads and larger attachments only; do not put ordinary recap text blobs in R2 by default.
- **Authentication**: establish a real server-verified user identity before enabling any D1 read/write route.
- **Authorization**: every query must scope by authenticated owner ID; never trust an owner ID sent by the browser.
- **Privacy**: store only the minimum source material needed. Make raw-source retention explicit and user-controlled.
- **Migration**: apply `migrations/0001_cloud_library.sql` only after the chosen auth schema provides the referenced `users(id)` table.

## Provisioning sequence

1. Create a Cloudflare D1 database named `clankrecap-library`.
2. Record its database ID. The current database ID is `ba95d185-6d53-46da-ac5c-457350f23587`.
3. Choose and configure authentication (including session signing secrets and session-cookie protections).
4. The `DB` binding is now configured in `wrangler.jsonc` for `clankrecap-library`. Deploy the Worker so the binding is available at runtime; verify the binding is also present in the Cloudflare Worker settings.
5. Add the authentication tables/migrations, then apply the Cloud Library migration.
6. Implement and test owner-scoped API routes before enabling the Library UI's cloud mode.
7. Create an R2 bucket only when attachment upload is implemented; it is not required for text recaps.

## Production safety

Until all steps above are complete, the app must continue to use browser-local storage and must not claim cross-device sync. A missing D1 binding must never break the existing recap flow. Do not place database IDs, API tokens, session secrets, or credentials in client-side code.
