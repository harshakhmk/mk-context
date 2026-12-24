# API Conventions (v2.1)

- **Routes**: Plural nouns in `kebab-case` (e.g., `/api/user-profiles`, `/api/auth-tokens`).
- **Response Envelope**: Always return `{ data, meta, error }` JSON structure.
- **Validation**: Validate all request payloads at the boundary using schema validators.
- **Auth**: Every protected route must verify JWT via `requireAuth` middleware (per ADR-003).
