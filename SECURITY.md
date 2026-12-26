# Security Policy

## Supported deployment

ClankRecap production runs on Cloudflare Workers. The Vercel hostname is a public-facing proxy and is not the production application runtime.

## Reporting a vulnerability

Please do not publish exploit details, credentials, private keys, seed phrases, or personal data in a public issue.

Report suspected vulnerabilities privately to the repository maintainers through GitHub's private vulnerability reporting feature, if enabled. Include:
- The affected page, API route, or component.
- Reproduction steps that do not expose real user data or secrets.
- Expected and observed behavior.
- Potential impact and any safe proof of concept.

## Security checks

The repository uses automated dependency auditing, CodeQL static analysis, and pull-request dependency review. Passing automated checks does not guarantee that the application is free of vulnerabilities; manual review and runtime testing are still required.
