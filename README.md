# ClankRecap

ClankRecap turns long-form information into a clear, useful overview.

## What it does

- Generate an AI recap, key takeaways, facts, opinions, conclusions, verification notes, and source structure.
- Create a local extractive preview when AI generation is unavailable.
- Import source material by pasting text, entering a public article URL, or uploading a TXT, Markdown, CSV, or JSON file.
- Adjust reading size, copy a recap, or export it as Markdown.
- Keep recent history and a searchable saved library in the current browser.
- Save drafts automatically in the current browser.

## AI processing

The app sends source text to the server-side `/api/recap` endpoint when AI generation is requested. The endpoint uses the Cloudflare Workers AI binding with the `@cf/google/gemma-4-26b-a4b-it` model.

No third-party AI-provider API key is stored in the app. If AI generation is unavailable, ClankRecap creates a local extractive preview instead. Source text is limited to 50,000 characters and 200 KB per request.

The endpoint validates JSON input, rejects cross-origin browser requests, caps output fields, and disables response caching. A Cloudflare Workers Rate Limiting binding limits AI generation to 10 requests per 60 seconds per client IP. Cloudflare documents these limits as approximate and local to each Cloudflare location, not a strict global quota; users behind the same public IP may share the allowance. For stronger public-abuse protection, consider a Cloudflare WAF rule for `/api/recap` and monitor HTTP 429 responses. Workers AI usage is subject to Cloudflare account limits and charges; review current pricing and usage in your Cloudflare dashboard.

## URL and file imports

The `/api/extract` endpoint accepts public HTTP(S) article URLs and extracts readable page content from supported pages. It applies URL, redirect, response-size, timeout, and public-address checks. Extraction is best-effort: sites that block automated requests, require sign-in, or render content only in a browser may not be importable.

File import currently supports TXT, Markdown, CSV, and JSON files up to 200 KB, with extracted text limited to 50,000 characters.

## Privacy and storage

Drafts, recent history, and saved recaps are currently stored in the browser's local storage. They are not synced between devices or browsers. Clearing site data can remove this local library.

Passwordless email sign-in is being integrated with Clerk. The D1 schema and owner-scoped Cloud Library foundation are in `migrations/0001_cloud_library.sql`; cloud sync remains disabled until Clerk is configured, server-side session verification is implemented, and authenticated read/write endpoints are tested. See `docs/cloud-library.md` for activation steps.

When AI generation is requested, the supplied source text is sent to Cloudflare Workers AI for processing. Review your source material before submitting it.

## Runtime and hosting

Production target: **Cloudflare Workers**.

The Next.js application uses the OpenNext Cloudflare adapter to run the App Router on Workers. Wrangler configuration includes the Workers AI binding, rate limiter, static assets, and observability.

## Local development

```bash
npm install
npm run dev
```

Workers AI does not run as a local mock. The configured remote binding calls Cloudflare's service, so AI requests made during local development also use your Cloudflare account and may incur usage charges.

## Test on the Cloudflare Workers runtime

```bash
npm run preview
```

## Deploy to Cloudflare Workers

Authenticate Wrangler with your Cloudflare account, then run:

```bash
npm run deploy
```

Cloudflare Workers Builds can also deploy this repository using `npm run deploy`.

## Onchain integration

The read-only `/onchain` workspace connects to Clanker's public API for Base token search and trending discovery, token market details, hourly OHLCV candles, recent trades, and top-holder distribution. It also reads Base mainnet JSON-RPC for address balance, account nonce, and contract bytecode checks. The API routes run server-side and are protected by a dedicated Cloudflare rate-limit binding. No wallet connection, transaction signing, trading, or token deployment is performed.

The Clanker token list is third-party indexed data and may be delayed or incomplete. Address inspection uses `BASE_RPC_URL` when configured as a Cloudflare secret/variable, otherwise it falls back to Base's public mainnet RPC, which is rate-limited and intended for light usage. For production-scale traffic, configure a dedicated Base RPC provider endpoint as `BASE_RPC_URL`.

## Next improvements

- Expand extraction coverage for more article and transcript formats.
- Add automated tests for URL extraction and recap response validation.
- Improve operational monitoring as public usage grows.
- Complete authenticated D1-backed cross-device sync, then add R2 only for larger source attachments. See `docs/cloud-library.md`.

## Stack

- Next.js App Router
- React
- TypeScript
- OpenNext Cloudflare adapter
- Cloudflare Workers AI
- Cloudflare Workers
- Clerk authentication
- Plain CSS

## Search and social previews

The public-facing site uses canonical metadata for `https://clank-recap.vercel.app`, Open Graph and X/Twitter preview metadata, a static 1200×630 social preview asset at `/clankrecap-social.svg`, an SVG favicon, a web app manifest, `/robots.txt`, and `/sitemap.xml`. The Vercel hostname is the public entry point; production application hosting remains on Cloudflare Workers.
