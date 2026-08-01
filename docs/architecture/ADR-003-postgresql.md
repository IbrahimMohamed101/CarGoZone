# ADR-003: Use PostgreSQL

## Status

Accepted.

## Decision

Use PostgreSQL as the central transactional database.

## Reasons

- Shipment custody, payment, trip handover, and delivery operations need reliable constraints and transactions.
- The data contains clear relations and historical records.
- PostgreSQL supports strong indexing, constraints, JSON where appropriate, and mature operational tooling.

## Consequences

- Database constraints are part of the correctness model.
- Migrations are required for every schema change.
- Money is stored as integer minor units with an ISO currency code.
