# Security checklist

The security guardian catches secrets and a few dangerous patterns. These items need a person or an agent to read the code.

## Authentication, fail closed
- [ ] In production, or when listening beyond loopback, every `/api/*` route except `/api/health` requires a verified token. A missing server secret rejects the request.
- [ ] Tokens are compared with `crypto.timingSafeEqual`, or verified as signed identity tokens.
- [ ] Development and QA endpoints are disabled in production.
- [ ] Unmatched `/api/*` paths return a JSON 404.

## Outbound requests to user-supplied URLs (SSRF)
- [ ] Only `http` and `https` are accepted.
- [ ] The host is resolved with `dns.lookup(host, { all: true })` and every address is rejected if private, loopback, link-local (including `169.254.169.254`), CGNAT or an IPv4-mapped IPv6 form of those.
- [ ] The check runs again on every redirect hop, with redirects followed manually.
- [ ] A test covers a public name that resolves to loopback.

## Input and output
- [ ] Request bodies are validated against a schema and size-limited.
- [ ] Errors returned to clients carry no stack traces, secrets or internal paths.
- [ ] External calls have a timeout (`AbortSignal.timeout`).

## Container
- [ ] Runs as a non-root user, starts with `node`, ships no dev dependencies.
