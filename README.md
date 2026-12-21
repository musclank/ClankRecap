# ClankRecap

ClankRecap turns long-form information into a clear, useful overview.

## Product foundation

- Universal text input for articles, transcripts, conversations, notes, and research
- Recap, key-insight, and content-structure views
- Browser-local saved recap library
- Responsive dark interface
- No API key, database, or account required for the first preview

## Runtime and hosting

Production target: **Cloudflare Workers**.

The current Next.js application is configured with the OpenNext Cloudflare adapter. This keeps the existing Next.js App Router code and prepares it for the Workers runtime.

Cloudflare currently recommends vinext for new Next.js applications. OpenNext remains a documented deployment path and is used here to preserve the existing Next.js project with minimal changes. Revisit vinext if a compatibility or maintenance reason makes migration worthwhile.

## Preview limitation

The current recap generator is a lightweight extractive browser-side preview. It does not call an AI model and does not fetch or parse external URLs. This keeps the first version simple and private while the product experience is validated.

## Local development

```bash
npm install
npm run dev
```

## Test on the Cloudflare Workers runtime

```bash
npm run preview
```

## Deploy to Cloudflare Workers

Authenticate Wrangler with your Cloudflare account, then run:

```bash
npm run deploy
```

You can also connect this GitHub repository to Cloudflare Workers Builds. Use `npx opennextjs-cloudflare build` as the build command and `npx opennextjs-cloudflare deploy` as the deploy command.

## Next product milestones

1. Add a server-side AI provider behind a small, replaceable interface.
2. Add safe URL ingestion for supported public pages.
3. Add transcript and file import.
4. Add persistent accounts and synced archives only when needed.

## Stack

- Next.js App Router
- React
- TypeScript
- OpenNext Cloudflare adapter
- Cloudflare Workers
- Plain CSS
