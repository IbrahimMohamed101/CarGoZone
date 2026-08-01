# Contributing

## Before coding

1. Read the relevant use case.
2. Identify the owning module.
3. Confirm the state transition and business rules.
4. Add or update tests with the implementation.

## Rules

- Do not put business rules in Fastify route handlers.
- Do not update tables owned by another module directly.
- Do not expose a generic endpoint that accepts an arbitrary shipment status.
- Use transactions for operations that must succeed or fail as one unit.
- Sensitive write operations must consider authorization, audit, and idempotency.
- Prefer one complete vertical slice over many unfinished layers.
