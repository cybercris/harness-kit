# Changelog

## Unreleased
- Five thinking prompts: `stress-test-plan`, `decision-matrix`, `interview-me`, `learn-topic`, `tighten-text` (32 prompts). Topics prompted by a public post from gut1n; wording is original.
- `docs/external-skills.md`: audited third-party skills with license, pinned commit, hooks and telemetry. Referenced, not bundled.

## 0.3.0
- New skills: `always-make-beautiful-readme` (docs) and `market-truth-check` (product, with a 0-10 score and an 8 cut-off).
- `rule-from-mistake`: when an existing rule is broken again, propose a blocking check (test, lint or CI), created only with your OK. Idea prompted by Jarbas Gouveia's [rules-to-gates](https://github.com/jjgouveia/rules-to-gates).

## 0.2.1
- check: only the template placeholders (`TODO: describe the stack`, `TODO: command that runs ...`) fail; a plain "TODO" inside a rule no longer does.
- init: warns when the stack was not detected and AGENTS.md still has TODO lines.
- cli: `--skills` and `--tools` without a value now fail with a clear message instead of silently using defaults.
- update: files that did not change are no longer listed as "updated".
- Published README now matches the repository (npm install command, no "not on npm yet").

## 0.2.0
- 40 skills in 9 categories, 27 prompts. `add <category>` installs a whole category.
- Published on npm as `@cybercris/harness-kit`.

## 0.1.0
- First release: init, add, update, list, prompt, check.
