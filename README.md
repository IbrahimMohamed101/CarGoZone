# Car Go Zone Backend

Backend foundation for Car Go Zone, built as a **Modular Monolith** with Fastify, TypeScript, and PostgreSQL.

## Current scope

This initial commit contains only the engineering foundation:

- Fastify application factory separated from server startup.
- Environment validation.
- PostgreSQL connection plugin.
- Unified error handling.
- Request timing and request IDs.
- OpenAPI and Swagger UI.
- Liveness and readiness endpoints.
- Initial business module boundaries.
- Architecture Decision Records.
- Initial database DBML reference.
- Unit and HTTP tests.
- Docker and GitHub Actions foundations.

Business features such as creating shipments are intentionally not implemented yet. They will be added as complete vertical slices.

## Requirements

- Node.js 22 or newer.
- Docker and Docker Compose.
- npm.

## Local setup

```bash
cp .env.example .env
npm install
# Commit the generated package-lock.json before the first shared release.
docker compose up -d postgres
npm run dev
```

Open:

- Liveness: `GET http://localhost:3000/health/live`
- Readiness: `GET http://localhost:3000/health/ready`
- Swagger: `http://localhost:3000/docs`

## Quality commands

```bash
npm run typecheck
npm run lint
npm test
npm run build
npm run check
```

## Architecture

Read the documents in [`docs/architecture`](docs/architecture) before adding business features.

The first planned vertical slice is documented in:

[`docs/use-cases/create-shipment.md`](docs/use-cases/create-shipment.md)

## Module ownership rule

A module is the only part of the application allowed to write to the tables it owns. Other modules communicate through explicit application contracts rather than importing infrastructure repositories or updating another module's tables directly.
