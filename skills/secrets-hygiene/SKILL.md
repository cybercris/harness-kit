---
name: secrets-hygiene
description: Use when code touches API keys, tokens, passwords or credentials, or when a secret may have been committed or logged. Keeps secrets out of code, logs and history.
---

# Secrets hygiene

- Secrets come from environment variables or a secret manager. Never from code, tests, fixtures or committed config.
- Keep a `.env.example` with names and fake values. `.env*` files are in `.gitignore`.
- Never print a secret. Mask it in logs and error messages, including request headers and URLs with tokens.
- Use the narrowest scope and shortest expiry the provider allows.
- Server-only secrets never reach browser bundles or mobile apps. Check build output for them.

If a secret was committed or logged:
1. Revoke and rotate it first. Deleting the commit is not enough.
2. Then remove it from the code and, if the repo policy allows, from history.
3. Check provider logs for use of the leaked key.

Report what was found, what was rotated and what still needs a human.
