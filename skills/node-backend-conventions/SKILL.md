---
name: node-backend-conventions
description: Use when writing or reviewing a Node.js or TypeScript backend (Express, Fastify, Nest, serverless). Validation, auth, errors, config and shutdown done right.
---

# Node backend conventions

- Validate every request body, query and param at the edge with a schema (zod, valibot, joi or the framework's own).
- Every route except health checks requires auth in production. Fail closed when config is missing.
- Central error handler: known errors map to status codes; unknown ones return 500 with a request id, details go to logs.
- Config comes from environment variables, validated at startup. The app refuses to start with missing required config.
- Outbound HTTP calls have timeouts and limited retries. User-supplied URLs are checked against private network ranges (SSRF).
- Do not block the event loop: no sync file or crypto calls in request paths, stream large payloads.
- Handle SIGTERM: stop accepting requests, finish in-flight ones, close connections.
- Rate-limit public and auth endpoints. Set security headers.
- Use `spawn` with an argument array and no shell when running other programs.

Report the routes touched and how each is validated and authorized.
