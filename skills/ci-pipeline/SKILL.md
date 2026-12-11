---
name: ci-pipeline
description: Use when creating or fixing a CI workflow (GitHub Actions, GitLab CI and similar). Fast, cached, secure pipelines that block bad merges.
---

# CI pipeline

- Run the same commands as AGENTS.md: install, lint, typecheck, test, build. Fail on the first error.
- Use the lockfile install (`npm ci`, `pip install -r` with hashes, `go mod download`). Cache dependencies by lockfile hash.
- Test the versions you support with a small matrix. Do not matrix everything.
- Pin third-party actions to a version or commit. Give the workflow token the least permissions (`permissions: contents: read` by default).
- Never echo secrets. Pull requests from forks do not get secrets.
- Add a timeout to every job. Cancel superseded runs on the same branch.
- Make the main branch require the pipeline to pass before merge.
- When CI fails, read the log, reproduce locally with the same command, fix the cause. Do not re-run until green.

Report total run time and which checks are required for merge.
