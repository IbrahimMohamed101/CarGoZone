# ADR-005: Use Explicit Business Transitions

## Status

Accepted.

## Decision

Do not expose a generic endpoint that changes shipment, parcel, trip, or courier-task status to an arbitrary value.

Use named business operations such as:

- `receiveParcel`
- `approveInspection`
- `dispatchTrip`
- `receiveTrip`
- `completeDelivery`
- `cancelShipment`

Each operation validates the current state, authorization, required evidence, and side effects.

## Consequences

- State transitions are easier to audit and test.
- Adding a transition requires a use-case change rather than a generic database update.
