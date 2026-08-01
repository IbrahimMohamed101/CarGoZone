# Module Map

| Module           | Responsibility                          | Owned tables                                                                |
| ---------------- | --------------------------------------- | --------------------------------------------------------------------------- |
| Identity         | Accounts, roles, and permissions        | users, roles, permissions, user_roles, role_permissions                     |
| Contacts         | People and reusable addresses           | contacts, contact_addresses                                                 |
| Branches         | Company offices and staff assignment    | branches, user_branches                                                     |
| Shipments        | Shipment lifecycle and parties          | shipments, shipment_parties, shipment_statuses, shipment_status_history     |
| Parcels          | Physical parcels and inspections        | parcels, parcel_categories, parcel_inspections                              |
| FollowUp         | Communications, tasks, and appointments | communications, follow_up_tasks, appointments                               |
| Pricing          | Quotes and quote lines                  | quotes, quote_items                                                         |
| Payments         | Payments and payment evidence           | payments, payment_evidences                                                 |
| Trips            | Inter-branch movement and discrepancies | trips, trip_parcels, trip_discrepancies                                     |
| Courier          | Pickup and delivery tasks               | courier_tasks, courier_task_parcels, courier_attempts, delivery_proofs      |
| ExternalDelivery | CDEK and other partners                 | delivery_partners, external_deliveries                                      |
| Platform         | Technical cross-cutting records         | files, file_links, otp_codes, audit_logs, idempotency_keys, shipment_events |

## Ownership rule

A module is the only component permitted to write to its owned tables. Another module must request a business operation through an explicit application contract.
