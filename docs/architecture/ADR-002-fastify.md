# ADR-002: Use Fastify Standalone

## Status

Accepted.

## Context

The backend needs a small, testable HTTP composition layer with runtime schemas and explicit dependencies.

## Decision

Use Fastify Standalone with TypeScript rather than a larger application framework.

## Reasons

- Fastify plugins and encapsulation map well to modular boundaries.
- Route schemas provide runtime validation and OpenAPI documentation.
- The application factory can be tested with `app.inject()` without opening a network port.
- Dependencies remain explicit through manual composition.

## Alternatives considered

- NestJS: rejected because its framework and DI conventions exceed the current needs.
- Express: rejected because schema integration and plugin encapsulation would require more assembly.

## Consequences

- The team owns the project structure and dependency composition.
- Plugins and modules will be registered manually at first.
- No dependency-injection container will be introduced until a concrete need appears.

## When to revisit

Revisit only if Fastify becomes a measured constraint or the application requirements change materially.
