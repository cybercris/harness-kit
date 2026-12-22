# Changelog

## Unreleased
- `AGENTS.md` template: "Ask before" now includes deploying, publishing, sending messages and spending money, and the agent stops after 3 failed attempts at the same problem. Existing projects keep their `AGENTS.md`; edit the lines by hand.
- Skills for apps with agents: `llm-app-guardrails` adds step and cost limits, a policy per kind of action and when to split into several agents; `llm-evals` adds final-state grading, repeated runs and transcripts; `observability` adds a trace per LLM run.
- Not measured: these lines were not tested for their effect on agent behavior.

## 0.4.3
- `AGENTS.md` template: the handoff rule now reads "Before stopping, every time, update `PROGRESS.md` with what was agreed for next time" instead of "After a long session...". In a pilot where each conversation started from a fresh clone (only committed files travel), the old wording did not fire in short conversations and `PROGRESS.md` stayed empty; the new wording did in 2 of 2 runs, matching a hand-written 5-line rule. n=2, one repo, one model: an indication, not proof. Existing projects keep their `AGENTS.md`; edit the line by hand.
## 0.4.2
- `check` warns when `CLAUDE.md` or `GEMINI.md` carry 5 or more lines of their own next to `@AGENTS.md`: tools other than Claude never see them.
- New `antigravity` target: `init --tools antigravity` installs skills in `.agents/skills`, the only folder Antigravity reads. It is part of the default tools; `gemini` stays for the legacy CLI. `check` validates `.agents/skills` too.
- New `check --run`: runs the Test, Lint and Typecheck commands from `AGENTS.md` (no shell, 2-minute limit) and reports pass, red suite or cannot start. Shell syntax is skipped, and `pnpm`, `yarn`, `mvn` and `gradle` are skipped on Windows.
- README says what was measured: the rules file and handoff changed agent behavior in our test, the skills did not. The `AGENTS.md` template is unchanged on purpose, because it is exactly what that test measured.

## 0.4.1
Bug fixes found by testing the published 0.4.0.
- Detection: `package.json` with a BOM is read; an unreadable one leaves TODO lines and says why; bun uses `bun run`; `packageManager` and the workspace lockfile are honored; Gradle without a wrapper uses `gradle`; a tooling-only `package.json` no longer hides Python or another language.
- Safety: nothing is written through a link that leads outside the project.
- `update` does not bring back deleted skills (a skills folder that is missing altogether is still restored). `add` uses the tools already set up. Files identical to the shipped ones are no longer called "edited by you".
- A manifest with a BOM or without `files` works; a corrupt one is named before anything is written.
- `check`: fewer false secret alarms and more real ones caught (`OPENAI_API_KEY=`, `*_PASSWORD`, `*_TOKEN`, quoted keys); line count no longer off by one; quoted and block frontmatter and linked skill folders work; `CLAUDE.md` and `GEMINI.md` need a real `@AGENTS.md` import.
- CLI: stray arguments and unknown short flags are refused; `--option=value` works; `core` combines with other names; `init --tools codex` says no skills were installed.

## 0.4.0
- **Breaking:** `init --force` is gone, because it deleted the rules you had written in `AGENTS.md`. To regenerate a file, delete it and run `init`.
- `init` adds `@AGENTS.md` to an existing `CLAUDE.md` or `GEMINI.md`, keeping its content.
- `add` and `update` with only `--tools codex` now fail with an explanation instead of doing nothing.
- `update` works across Windows and Linux (manifest paths use `/`), ignores CRLF line endings, and only refreshes what each tool has installed.
- Detected stacks without a test or lint command get `(none)` and a warning, so the first `check` passes. The npm placeholder test script is ignored.
- `check` no longer flags references to environment variables as secrets.
- CI also runs on Windows.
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
