# Repository guidance

## Product and platform

- This repository is ClankRecap, a text recap and analysis product.
- Cloudflare Workers is the production hosting target. Do not migrate deployment to Vercel.
- Keep the application compact. Avoid adding dependencies, third-party APIs, or infrastructure unless they solve a concrete user need.
- Preserve existing working behavior unless the task explicitly asks to change it.

## Anti-slop development

For every UI, visual, user-facing copy, or code-comment task:

1. Read `DESIGN.md` for the existing product direction.
2. Read `antislop.md` and apply its purpose test and craftsmanship checks while working.
3. Do not mistake visual minimalism for quality. The result must remain specific to ClankRecap and useful to real users.
4. Do not introduce generic dashboard patterns, decorative effects, filler copy, fake controls, or unnecessary abstractions.
5. Preserve accessibility, keyboard behavior, responsive layouts, and meaningful loading, empty, success, and error states.
6. Run the available relevant checks before reporting completion. State clearly when a check could not be run.

The active anti-slop mode for this project session is DURING: apply the rules while planning and implementing, not only as a final audit.

## Code quality

- Keep TypeScript types explicit where they improve safety.
- Keep server-side validation and security boundaries intact.
- Do not expose secrets or assume client-side checks are security controls.
- Avoid unrelated refactors and do not add comments that merely narrate obvious code.
- Keep user-facing website text free of literal backslash-n sequences.
