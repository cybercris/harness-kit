---
name: security-check
description: Use before merging code that handles user input, auth, files, network calls, secrets or dependencies. A short checklist with concrete things to grep for.
---

# Security check

Go through the change and answer each one with file and line, or "not applicable":

- **Input**: is every external input validated and encoded for where it ends up (SQL, shell, HTML, path, URL)?
- **Auth**: does each new route or action check who is calling and what they may do?
- **Secrets**: any key, token or password in code, logs, tests or config? Search for `key`, `token`, `secret`, `password`.
- **Data**: is sensitive data logged, returned in errors or stored in plain text?
- **Dependencies**: any new package? Is it maintained, and is the version pinned?
- **Files and network**: path traversal, unrestricted uploads, requests to user-supplied URLs.
- **Errors**: do failures leak stack traces or internals to the client?

Report findings by severity. Do not fix unrelated issues in the same change.
