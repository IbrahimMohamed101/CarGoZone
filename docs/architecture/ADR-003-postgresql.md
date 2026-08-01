# ADR-003: Use PostgreSQL

## Status

Accepted.

## Context

CarGoZone records related operational, financial, custody, and historical data that must remain consistent.

## Decision

Use PostgreSQL as the central transactional database.

## Reasons

- Shipment custody, payment, trip handover, and delivery operations need reliable constraints and transactions.
- The data contains clear relations and historical records.
- PostgreSQL supports strong indexing, constraints, JSON where appropriate, and mature operational tooling.

## Alternatives considered

- Document databases: rejected because relations and multi-record consistency dominate this domain.
- An ORM-first data layer: deferred; direct `pg` queries keep SQL and transaction boundaries explicit at this stage.

## Consequences

- Database constraints are part of the correctness model.
- Migrations are required for every schema change.
- Money is stored as integer minor units with an ISO currency code.

## When to revisit

Revisit the access approach when repeated implemented use cases demonstrate a concrete need; revisit PostgreSQL only if requirements no longer fit a relational transactional store.
