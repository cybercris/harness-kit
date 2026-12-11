---
name: api-design
description: Use when adding or changing an HTTP, RPC or library API. Consistent naming, errors, pagination, versioning and backwards compatibility.
---

# API design

- Follow the conventions already in the codebase before any general rule.
- Resources are nouns, actions are HTTP verbs. Use consistent casing and plural names.
- Validate every input at the edge and return 400 with field-level messages. 401 is not logged in, 403 is not allowed, 404 is not found, 409 is conflict.
- One error shape for the whole API: code, message, details.
- Lists are paginated from day one (cursor or limit/offset) with a max page size.
- Writes that may be retried accept an idempotency key.
- Never break existing clients: add fields, do not rename or remove them. If you must break, version it and document the migration.
- Do not return internal ids, stack traces or fields the caller may not see.
- Document every endpoint with an example request and response.

Report new or changed endpoints and whether any change is breaking.
