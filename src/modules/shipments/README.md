# Shipments Module

Owns shipment identity, parties, lifecycle state, and state history.

Planned tables: `shipments`, `shipment_parties`, `shipment_statuses`, and `shipment_status_history`. Other modules must not write these tables or import Shipments infrastructure. Planned public contracts cover named lifecycle operations and read-only shipment summaries.

The first vertical slice is Create Shipment. Its domain, application, infrastructure, and presentation layers will be filled only as that slice is implemented.
