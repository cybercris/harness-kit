---
name: observability
description: Use when adding a feature that runs in production, or when a bug cannot be explained from the code. Adds structured logs, metrics and traces that answer "what happened?".
---

# Observability

- Log events, not prose: structured key-value logs with a stable event name, ids (request, user, job) and outcome.
- One log per meaningful step at the right level: error = needs a human, warn = degraded, info = business event, debug = off in production.
- Never log secrets, tokens, passwords or full personal data.
- Propagate a request or trace id across services, queues and jobs.
- Add metrics for the four signals: traffic, errors, latency (p50/p95/p99) and saturation.
- For LLM calls and agents, keep one trace per run with a span per step: prompt version, tool called, result, tokens, cost, latency. The OpenTelemetry GenAI conventions give the field names. Turn each production failure into an eval case.
- Every alert has an owner, a threshold that means user impact, and a first step to take.
- For a production bug, first write the query that would have shown it, then add what was missing.

Report the logs and metrics added and the question each one answers.
