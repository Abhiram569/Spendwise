# Contributing to SpendWise

Thank you for your interest in contributing to SpendWise!

## Development Workflow

1. Fork the repository and create a feature branch (`git checkout -b feat/your-feature`).
2. Install dependencies: `npm install`.
3. Copy `.env.example` to `.env.local` (leave Supabase blank to use Demo Mode locally).
4. Make your changes cleanly with strict TypeScript types and Zod validation for any new input.
5. Add or update unit tests in `tests/` for financial calculations, validation, or schema changes.
6. Run verification checks before opening a PR:
   ```bash
   npm run typecheck
   npm run lint
   npm run test
   npm run build
   ```
7. Never commit `.env`, `.env.local`, API keys, or service role secrets.

## Code Guidelines

- Keep database queries and financial business logic separated from UI components (`src/lib/`).
- Use semantic HTML, accessible labels, and responsive layouts without horizontal overflow.
- Any new user-owned database table **must** include Row Level Security (RLS) policies scoped to `auth.uid()`.
- Avoid double-counting in budget summaries, goal contributions, and recurring payments.
