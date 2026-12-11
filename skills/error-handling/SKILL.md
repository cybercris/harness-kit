---
name: error-handling
description: Use when adding or reviewing code that can fail (I/O, network calls, parsing, user input, background jobs). Errors are handled once, at the right layer, with a useful message.
---

# Error handling

- Fail fast on programmer errors (bad arguments, broken invariants). Handle expected failures (network, missing file, bad input).
- Catch only where you can do something: retry, fall back, translate, or show the user a next step. Otherwise let it propagate.
- Never swallow an error. No empty catch, no catch that only logs and continues with bad data.
- Keep the cause: wrap errors with context ("loading config from X") and the original error.
- Network calls have a timeout and a bounded retry with backoff, only for idempotent operations.
- Messages for users are short, in their language and say what to do next. Stack traces and internals go to logs only.
- Background jobs record failures somewhere a human will see them.

Report each failure path you handled and what the user or operator sees.
