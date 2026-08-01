# Coding Agent Guide

## Architecture and boundaries

- This backend is a modular monolith: one deployable Fastify application, split by business capability.
- A module owns its tables and is the only module allowed to write them. Communicate across boundaries through explicit application contracts.
- Keep routes thin. Validation and transport mapping belong in `presentation`; orchestration belongs in `application`; rules belong in `domain`; PostgreSQL adapters belong in `infrastructure`.
- Do not introduce a DI container, event bus, generic base repository, or other abstraction without at least one concrete use.

## Correctness rules

- Keep TypeScript strict and never hide errors with `any` or unexplained lint disables.
- Throw `AppError` for expected application failures. Let the central handler produce the public HTTP error contract; never leak stack traces.
- Sensitive write operations require an explicit transaction boundary, audit data, authorization review, and idempotency protection.
- State changes are named business operations, not generic status setters.

## Commands

```bash
npm install
npm run dev
npm run typecheck
npm run lint
npm run format:check
npm test
npm run build
```

Database-backed tests require the development PostgreSQL service from `docker-compose.yml`.

## Git workflow

Do not commit to or push `main` until typecheck, lint, formatting, tests, and build pass. Never commit `.env`, credentials, generated output, coverage, or `node_modules`.
