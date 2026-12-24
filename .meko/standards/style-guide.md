# Style Guide

- **Language**: TypeScript strict mode (`"strict": true`), ES Modules (`import`/`export`).
- **Components**: Use React functional components with Compound Component pattern (per ADR-001).
- **Error Handling**: Always use `Result<T, E>` pattern (`{ ok: true, value } | { ok: false, error }`) instead of throwing raw exceptions in business logic.
- **Formatting**: 2-space indentation, single quotes, trailing commas.
- **No direct DOM manipulation** (`document.getElementById`, etc.) inside React components.
