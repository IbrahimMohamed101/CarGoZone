# ADR-005: Use Explicit State Machines

## Status

Accepted.

## Context

Shipment, parcel, trip, and courier states carry business meaning. Arbitrary status updates can bypass evidence, authorization, and side effects.

## Decision

Model named operations such as `receiveParcel`, `approveInspection`, `dispatchTrip`, `receiveTrip`, `completeDelivery`, and `cancelShipment`. Each operation validates its source state, authorization, evidence, and side effects.

## Alternatives considered

- A generic status update endpoint: rejected because it cannot safely express transition-specific rules.
- A workflow engine now: rejected because the implemented workflow is not yet complex enough to justify one.

## Reasons

- Named transitions are discoverable, auditable, and independently testable.
- Invalid transitions can be rejected before persistence.

## Consequences

- Adding a state transition requires an explicit use-case change.
- Transition history and audit records become part of sensitive write operations.

## When to revisit

Revisit if implemented workflows require configurable long-running orchestration that cannot be maintained clearly as explicit application use cases.
