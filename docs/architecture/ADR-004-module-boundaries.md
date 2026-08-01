# ADR-004: Define Module Ownership

## Status

Accepted.

## Decision

Each business module owns its write model and is the only module allowed to modify its tables directly.

## Rules

- Modules may expose application contracts for other modules.
- A module must not import another module's infrastructure repository.
- Cross-module reads should use an explicit reader contract or dedicated query service.
- Shared code must be technical and stable; business concepts stay in their owning module.

## Review trigger

Review a boundary when two modules require frequent synchronous changes to the same invariant. The answer may be to merge the modules, not automatically to add events.
