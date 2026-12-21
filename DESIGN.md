# ClankRecap Design Direction

This document records the visual direction already present in the application. It is a reference for future work, not a request to redesign the product.

## Product identity

ClankRecap turns long-form information into a clear, useful overview. The interface should feel like a focused reading and analysis instrument: calm, precise, editorial, and quietly technical.

## Personality

- Focused rather than loud.
- Editorial rather than dashboard-heavy.
- Technical without looking like a developer console.
- Confident and restrained; avoid decoration that competes with the source material or recap.

## Color

Preserve the existing palette unless a change has a clear product reason.

- Background: `#090b0b`
- Panel: `#101313`
- Borders: `#242a27`
- Primary text: `#f0f3ed`
- Muted text: `#89918b`
- Accent lime: `#c8f169`
- Dim lime: `#93b84a`

Use lime for meaningful emphasis, active states, and status. Do not turn every element into an accent.

## Typography

Preserve the current type roles:

- Manrope for brand and prominent headings.
- DM Sans for interface and body copy.
- DM Mono for compact metadata, labels, and technical status.

Keep hierarchy clear. Avoid using monospaced text for long-form reading.

## Shape and composition

- Prefer the existing restrained, low-radius panel language.
- Maintain clear separation between source input and generated output.
- Give long-form recap content enough width and line height to read comfortably.
- Use whitespace and alignment to establish hierarchy before adding decoration.
- Avoid default SaaS card grids, decorative gradients, glass effects, and ornamental icons unless each has a specific job.

## Interaction

- Every visible control must perform its stated action.
- Show clear disabled, loading, success, and error states.
- Keep focus indicators visible and keyboard interaction usable.
- On small screens, stack the source and output areas without horizontal overflow; preserve comfortable tap targets.

## Responsive behavior

The current layout uses a two-column workspace on wide screens and a single-column flow below 760px. Keep that behavior unless testing demonstrates a better solution. Check narrow screens around 390px as well as desktop widths.

## Content

Use concise, specific language. Describe what ClankRecap actually does. Avoid generic AI claims, inflated promises, repeated marketing slogans, and placeholder copy.

## Decision test

Before introducing a visual technique, state what it improves: hierarchy, comprehension, identity, feedback, or accessibility. If it serves none of these, leave it out.
