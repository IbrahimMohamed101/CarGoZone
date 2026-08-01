# ADR-001: Use a Modular Monolith

## Status

Accepted.

## Context

Car Go Zone is a system for one company with strongly connected operational workflows: shipment requests, parcels, pricing, payments, trips, branch handovers, courier work, and external delivery.

## Decision

Build one deployable backend and one PostgreSQL database while dividing the code into business modules with explicit ownership boundaries.

## Alternatives considered

- Microservices: rejected because current workflows need local transactions and independent deployment is not yet valuable.
- An unstructured monolith: rejected because table and business-rule ownership would become ambiguous.

## Reasons

- The workflows need strong local transactions.
- The business rules are still evolving.
- The current team does not need independently deployed services.
- A single deployment is easier to operate and debug.
- Clear module boundaries preserve a future extraction path if a real scaling or ownership need appears.

## Consequences

- Any code change deploys the backend application as one unit.
- Architecture discipline is required to stop modules from accessing each other's tables directly.
- Module boundaries must be reviewed and tested.

## When to revisit

Revisit when a module has a proven need for independent scaling, deployment, data ownership, or team ownership that outweighs distributed-system costs.
