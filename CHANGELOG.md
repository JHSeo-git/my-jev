# Changelog

## Unreleased

- Add an API-only Next.js project using Bun and Vercel AI SDK to evaluate inputs with Jev through AI Gateway.
- Add Boolean, Choice, Score, Mixed, and Cities endpoints with 23 English samples and a CLI runner.
- Add input validation, error handling, automated tests, and recorded Gateway responses in `verification/`.
- Update Next.js to 16.5.2 for the 2026-12-15 security release and refresh dependencies within their current majors.
- Update `ai` to 7.1.7, switch to `experimental_decide`, and keep JSON array `state` working by sending it as one JSON part now that top-level arrays are decision state parts.
- Replace ESLint (`eslint-config-next`) and Prettier with oxlint (type-aware via `oxlint-tsgolint`) and oxfmt, list `types` explicitly in `tsconfig.json` for TypeScript 7 type resolution, and run `typecheck` before `lint` in `check` so route types exist.
- Move to Bun 1.5.0: pin `packageManager` to `bun@1.5.0` and update `@types/bun` to 1.5.0; the existing lockfile format is unchanged.
