# ClankRecap

ClankRecap turns long-form information into a clear, useful overview.

## Product foundation

- Universal text input for articles, transcripts, conversations, notes, and research
- AI-generated recap, key insights, and content structure
- Browser-local saved recap library
- Responsive dark interface
- No separate AI-provider API key required

## AI processing

The app calls a small server-side endpoint at `/api/recap`, which uses the Cloudflare Workers AI binding and the `@cf/google/gemma-4-26b-a4b-it` model.

The Wrangler configuration declares the `AI` binding. No third-party API key is stored in the app. Source text is sent to Cloudflare Workers AI when a user requests an AI recap; the local preview is used if the AI service is unavailable.

Source material is currently limited to 20,000 characters per request. The endpoint validates JSON input, rejects cross-origin browser requests, caps output fields, and disables response caching. A Cloudflare Workers Rate Limiting binding limits AI generation to 10 requests per 60 seconds per client IP. Cloudflare documents these limits as approximate and local to each Cloudflare location, not a strict global quota; users behind the same public IP may share the allowance. For stronger public-abuse protection, add a Cloudflare WAF rule for `/api/recap` and monitor HTTP 429 responses. Workers AI usage is subject to Cloudflare account limits and charges. Review current pricing and usage in your Cloudflare dashboard.

## Runtime and hosting

Production target: **Cloudflare Workers**.

The Next.js application uses the OpenNext Cloudflare adapter to run the App Router on Workers.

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

## Next product milestones

1. Add safe URL ingestion for supported public pages.
2. Add transcript and file import.
3. Add stronger abuse protection and monitoring if public traffic grows.
4. Add persistent accounts and synced archives only when needed.

## Stack

- Next.js App Router
- React
- TypeScript
- OpenNext Cloudflare adapter
- Cloudflare Workers AI
- Cloudflare Workers
- Plain CSS
