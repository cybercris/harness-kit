---
name: docs-sync
description: Use when a change alters behavior, a command, a config option, an API or the setup steps. Updates README, docs and examples in the same change so docs never drift.
---

# Docs sync

1. List what changed for a user or a developer: commands, flags, env vars, endpoints, defaults, setup steps, screenshots.
2. Search the repo for each old name or value (README, docs/, examples/, comments, help text, AGENTS.md).
3. Update every hit in the same change. Remove docs for removed features.
4. Run every command you wrote in the docs, or mark it as not verified.
5. If a CHANGELOG exists, add one line under "Unreleased" in user terms.

Report the files you updated and any doc you could not verify.
