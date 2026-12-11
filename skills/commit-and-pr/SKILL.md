---
name: commit-and-pr
description: Use when committing, or opening a pull request. Writes clear commit messages and a PR description a reviewer can act on.
---

# Commit and PR

**Commit**
- Check `git status` and `git diff --staged`. Stage only files that belong to this change.
- Subject: imperative, under 72 chars, what and why in plain words (`Fix double charge on retry`).
- Body when needed: the reason, and anything surprising. No list of files.
- Never commit secrets, `.env`, build output or large generated files.

**Pull request**
- Title like the commit subject.
- Body: **What** changed, **Why**, **How to test** (exact commands), **Risk** and rollback, screenshots for UI.
- Keep it small. If the diff mixes topics, propose splitting it.
- Link the issue. Do not claim tests passed unless you ran them.
