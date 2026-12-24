# ClankRecap Design Direction

This document records the approved visual direction implemented in the application. It is a reference for future work, not a request to redesign the product.

## Product identity

ClankRecap turns long-form information into a clear, useful overview. The interface should feel like a focused reading and analysis instrument: calm, precise, editorial, and quietly technical.

## Personality

- Focused rather than loud.
- Editorial rather than dashboard-heavy.
- Technical without looking like a developer console.
- Confident and restrained; avoid decoration that competes with the source material or recap.

## Color

Use the supplied ClankRecap logo as the identity anchor. The shipped navy, blue, and restrained violet palette is intentional: it carries the logo's cool-toned identity into the interface while keeping body copy high-contrast and panels quiet.

- Page background: `#080f18`, with the deeper ambient background tones `#050916` and `#09152a`.
- Panel: `#0d1926`.
- Borders: `#24384a`.
- Primary text: `#f4f6f9`.
- Muted text: `#a2a6af` and `#8293a3`.
- Primary blue accent: `#318dc3`.
- Dim blue: `#0e4372`.
- Ambient violet: used sparingly in the background atmosphere, not for small text.

Use blue for meaningful emphasis, active states, and status. Do not turn every element into an accent. Keep normal-size text at or above a 4.5:1 contrast ratio and large text at or above 3:1.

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
- The subtle grid and blue-violet ambient background are retained because they extend the supplied logo and approved product-demo atmosphere; keep them behind content and non-interactive.
- Avoid adding more glass effects, decorative gradients, or glow treatments. Floating navigation is a single compact accent and should not compete with page content.

## Interaction

- Every visible control must perform its stated action.
- Show clear disabled, loading, success, and error states.
- Keep focus indicators visible and keyboard interaction usable.
- Give form fields persistent visible labels; placeholders are supplementary hints only.
- Interactive controls should have at least 44px touch height where practical.
- On small screens, stack the source and output areas without horizontal overflow; preserve comfortable tap targets.

## Responsive behavior

The current layout uses a two-column workspace on wide screens and a single-column flow below 760px. Keep that behavior unless testing demonstrates a better solution. Check narrow screens around 390px as well as desktop widths.

## Content

Use concise, specific language. Describe what ClankRecap actually does. Avoid generic AI claims, inflated promises, repeated marketing slogans, and placeholder copy.

## Decision test

Before introducing a visual technique, state what it improves: hierarchy, comprehension, identity, feedback, or accessibility. If it serves none of these, leave it out.
