# Database Migrations

Migrations will be added per vertical slice rather than generating all final tables at once.

The first business migration should support the `Create Shipment Request` use case only.

Every migration must:

- Be reviewed before production deployment.
- Preserve existing data.
- Include database constraints, not application validation only.
- Be tested against a clean database and an upgraded database.
