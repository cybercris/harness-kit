# Changelog

## Unreleased
- `protect` keeps your changes to `Protect main (solo dev)` when run again.
- The coverage gate runs the same tests as a `node --test` or `tsx --test` script; compound scripts are refused.
- `protect` now creates two rulesets, so admins can no longer force push or delete `main` by accident. Run it again to upgrade the single ruleset; `check` warns until then.
- The Dockerfile is only written with `package-lock.json`, a `build` script and `"start": "node dist/<file>.js"`; `llm-app` also copies `lib/`.
- `--coverage`: the job builds first, is refused for test runners it cannot measure, and survives a new `init`.
- Bun projects get `bun run <script>`; Yarn 2+ installs with `--immutable`.
- `init` reports a missing lockfile and Python files a Node profile does not cover.
- `SECURITY.md` describes the GitHub calls.

## 0.5.0-experimental.1
Experimental tag, not published to npm.

- `init --profile base|node-ts|web-app|llm-app` writes CI, CodeQL, Dependabot, PR and issue templates, secret-hygiene `.gitignore` lines, guardian scripts, a non-root Dockerfile and LLM guardrails. Each profile includes the one before it. Existing files are kept.
- `--coverage <pct>` adds a zero-dependency line coverage gate (off by default).
- `check` warns about missing pieces of the chosen profile.
- `protect --checks` keeps the commas inside matrix job names such as `test (ubuntu-latest, 22)`.
- The repo itself now has a CodeQL scan and weekly Dependabot updates for its actions.
- `protect [owner/repo]`: applies a solo-dev branch ruleset through `gh` (no deletion, no force push, PR rule with 0 approvals, admin bypass). `--checks` requires CI jobs, `--dry-run` previews.
- `init` offers that step when `origin` is on GitHub. The default answer is no.
- `check` warns when the GitHub repo has no active branch ruleset, and stays quiet if `gh` cannot tell.
- New skill: `protect-main` (git, 43 skills).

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
