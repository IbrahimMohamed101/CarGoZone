# ADR-004: Define Module Ownership

## Status

Accepted.

## Context

A shared process and database make cross-module shortcuts easy, which can erase ownership and couple future changes.

## Decision

Each business module owns its write model and is the only module allowed to modify its tables directly.

## Alternatives considered

- Shared repositories: rejected because they obscure ownership.
- Database access from any module: rejected because invariants could be bypassed.

## Reasons

- Business rules remain close to owned data.
- Explicit contracts make coupling visible and testable.

## Rules

- Modules may expose application contracts for other modules.
- A module must not import another module's infrastructure repository.
- Cross-module reads should use an explicit reader contract or dedicated query service.
- Shared code must be technical and stable; business concepts stay in their owning module.

## Consequences

- Cross-module work requires deliberate contracts and transaction design.
- Reviews must enforce boundaries that the runtime cannot fully enforce in one process.

## When to revisit

Review a boundary when two modules require frequent synchronous changes to the same invariant. The answer may be to merge the modules, not automatically to add events.
