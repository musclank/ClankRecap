# ClankRecap

ClankRecap turns long-form information into a clear, useful overview.

## Current foundation

- Universal text input for articles, transcripts, conversations, notes, and research
- Recap, key-insight, and content-structure views
- Browser-local saved recap library
- Responsive dark interface
- No API key, database, or account required for the first preview

## Important preview note

The current recap generator is a lightweight extractive browser-side preview. It does not call an AI model and does not fetch or parse external URLs. This keeps the first version simple, private, and easy to deploy while the product experience is validated.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Next product milestones

1. Add a server-side AI provider behind a small, replaceable interface.
2. Add safe URL ingestion for supported public pages.
3. Add transcript and file import.
4. Add persistent accounts and synced archives only when needed.

## Stack

- Next.js App Router
- React
- TypeScript
- Plain CSS
