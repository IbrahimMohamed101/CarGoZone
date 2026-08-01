# Contacts Module

Owns reusable people, organizations, and their addresses.

Planned tables: `contacts` and `contact_addresses`. Other modules must not write these tables or import Contacts infrastructure. Planned public contracts resolve or register shipment parties without exposing persistence details.
