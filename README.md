# CarGoZone Backend

Engineering foundation for the CarGoZone logistics backend. It is a Fastify standalone application organized as a practical modular monolith. This repository intentionally contains infrastructure and module boundaries only; shipment business features and the future 38-table schema are not implemented yet.

## Architecture and stack

- Node.js 20+, npm, strict TypeScript, and ESM.
- Fastify plugins for PostgreSQL, request context, errors, and OpenAPI.
- TypeBox request/response schemas and Swagger UI in development.
- PostgreSQL through a typed `pg` pool; no ORM or generic base repository.
- Vitest, ESLint, Prettier, Docker Compose, and GitHub Actions.

`buildApp()` composes plugins and modules without opening a port, so HTTP behavior is tested with `app.inject()`. `server.ts` owns listening and graceful shutdown.

## Prerequisites

- Node.js 20 or newer and npm.
- Docker with Compose v2, or the standalone `docker-compose` command.

## Setup

```bash
cp .env.example .env
npm install
docker compose up -d postgres
npm run dev
```

If Compose v2 is unavailable, replace `docker compose` with `docker-compose`.

## Environment variables

| Variable        | Purpose                   | Example                             |
| --------------- | ------------------------- | ----------------------------------- |
| `NODE_ENV`      | Runtime mode              | `development`                       |
| `HOST`          | Listen address            | `0.0.0.0`                           |
| `PORT`          | HTTP port                 | `3000`                              |
| `LOG_LEVEL`     | Fastify/Pino log level    | `info`                              |
| `DATABASE_URL`  | PostgreSQL connection URL | Development value in `.env.example` |
| `DB_POOL_MAX`   | Maximum pool connections  | `10`                                |
| `POSTGRES_PORT` | Local Compose host port   | `5432`                              |

Startup fails immediately when required runtime values are invalid. Never commit `.env`.

## Commands

```bash
npm run dev
npm run build
npm run start
npm run typecheck
npm run lint
npm run lint:fix
npm run format
npm run format:check
npm test
npm run test:unit
npm run test:integration
npm run test:e2e
npm run test:coverage
```

Integration tests require PostgreSQL. Unit and liveness tests do not query it.

## Health and API documentation

- `GET /health/live` — process liveness; does not query PostgreSQL.
- `GET /health/ready` — PostgreSQL readiness via a lightweight query.
- `GET /health` — non-sensitive overall health summary.
- `/docs` — Swagger UI in development only; the OpenAPI document remains registered by the application.

## Project structure

```text
src/
  config/                 validated runtime configuration
  plugins/                Fastify infrastructure plugins
  shared/                 small technical errors, types, and utilities
  modules/                module composition and initial boundaries
    branches/
    contacts/
    shipments/            domain/application/infrastructure/presentation
database/                 incremental migrations, seeds, and schema notes
tests/                    unit, integration, e2e, and helpers
docs/                     architecture, module map, and planned use cases
```

## Module ownership rule

Each module is the sole writer of its tables. Another module must call an explicit application contract and must never import that module's infrastructure repository or update its tables directly.

## Next step

Implement the [Create Shipment vertical slice](docs/use-cases/create-shipment.md): request/response schemas, domain rules, transaction, status history, follow-up task, audit, idempotency, and tests.
# CarGoZone
