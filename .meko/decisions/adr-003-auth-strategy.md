# ADR-003: Authentication & Error Handling Strategy

- **Status**: accepted
- **Tags**: auth, security, error-handling
- **Created By**: claude-code

## Context
Multiple agents were implementing auth checks and error handling differently across frontend and backend.

## Decision
1. Use stateless JWT with short-lived access tokens (15m) + HttpOnly refresh cookies.
2. All service functions return `Result<T, AppError>` instead of throwing.
3. Protected API routes must use `requireAuth` middleware.

## Consequences
- Consistent error propagation across Cursor, Codex, and Claude Code.
- Zero unhandled promise rejections in API handlers.
