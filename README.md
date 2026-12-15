# harness-kit

**Your agent keeps what you agreed on, across sessions.**

`harness-kit` sets up the files around your AI coding agent: a short `AGENTS.md` with your real commands and rules, a `PROGRESS.md` handoff log, optional skills and prompts, and a `check` that catches a broken setup. Zero dependencies. Works with Claude Code, Antigravity, Codex, Cursor, Copilot and anything that reads `AGENTS.md`.

**What we measured** (one synthetic project, 3 consecutive sessions, hidden tests; small samples, so read it as a hint): with no kit, the agent did the follow-up agreed at the end of session 1 in 0 of 6 Claude runs and followed a CHANGELOG rule in 1 of 6. With only `AGENTS.md`, both were 6 of 6. Antigravity gave the same pattern (0/3 against 3/3). Code correctness was identical in every arm. The skills added nothing we could measure: Claude read one in six runs. The value is the rules file and the handoff, not the skill count. Codex, Cursor and DeepSeek were not tested.

> Agent = Model + Harness. The model is Claude, GPT, Gemini or DeepSeek. The harness is everything else: instructions, context, tools, rules, memory and the check of the result.

```bash
cd your-project
npx @cybercris/harness-kit init
npx @cybercris/harness-kit check
```

Needs Node 18+. Published on npm as [`@cybercris/harness-kit`](https://www.npmjs.com/package/@cybercris/harness-kit).

It reads your `package.json` (or `pyproject.toml`, `go.mod`, `Cargo.toml`, Maven, Gradle, .NET) and fills in your real test, lint and build commands.

## What you get

```
AGENTS.md                      rules + commands + definition of done (source of truth)
CLAUDE.md, GEMINI.md           one line each: @AGENTS.md  (no drift between tools)
PROGRESS.md                    log so the next session starts where this one stopped
.claude/skills/<name>/SKILL.md reusable skills for Claude Code
.gemini/skills/<name>/SKILL.md the same skills for Gemini CLI (legacy)
.agents/skills/<name>/SKILL.md the same skills for Antigravity
```

The generated `AGENTS.md` is short on purpose:

```md
# Project rules
Stack: Node.js + TypeScript + React

## Commands
- Test: `npm test`
- Lint: `npm run lint`

## Definition of done
1. The commands above ran and you saw them pass.
2. New behavior has a test, or you said why not.
3. The diff contains only what was asked.
4. You wrote what you ran and what you did not run.

## Rules
Each line here comes from a real mistake.
```

## The 5 pieces

| Piece | What it is | In this repo |
|---|---|---|
| 1. Fixed guide | A short rules file the agent reads every time | `AGENTS.md` |
| 2. Right context | Only what matters, loaded when needed | skills, `@AGENTS.md` imports |
| 3. Definition of done | Tests, lint, typecheck before "finished" | `verify-before-done` skill |
| 4. Loop | Plan, execute, verify, fix, with a limit | `plan-first`, `debug-systematically` |
| 5. Memory outside the chat | A log the next session reads | `PROGRESS.md`, `progress-log` skill |

## Skills

42 skills in 11 categories. `init` installs the core four (marked ★). Add single skills or a whole category with `add`.

```bash
npx @cybercris/harness-kit add security-check write-tests   # single skills
npx @cybercris/harness-kit add frontend security            # whole categories
npx @cybercris/harness-kit init --skills all                # everything
npx @cybercris/harness-kit list
```

**Workflow** (`add workflow`)

| Skill | Use it when |
|---|---|
| `plan-first` ★ | The change is big or unclear. Plan, then wait for a yes. |
| `verify-before-done` ★ | Before any "done". Runs checks, reports evidence. |
| `rule-from-mistake` ★ | The agent repeated an error. Turns it into one rule, or a blocking check if the rule already failed. |
| `progress-log` ★ | End of session. Writes `PROGRESS.md`. |
| `task-breakdown` | A big or vague request. Splits it into vertical slices that each ship. |
| `context-budget` | Long sessions. Keeps the context small so the agent stays accurate. |
| `docs-sync` | Behavior, commands or config changed. Updates docs in the same change. |

**Quality** (`add quality`)

| Skill | Use it when |
|---|---|
| `debug-systematically` | Bug or failing test. Reproduce, hypothesize, test, fix. |
| `write-tests` | New behavior. Tests that fail for the right reason. |
| `characterization-tests` | Before touching legacy code. Pins today's behavior first. |
| `flaky-test-hunter` | A test fails sometimes. Finds the nondeterminism, no retries. |
| `e2e-tests` | Browser tests. Stable selectors, real flows, no sleeps. |
| `safe-refactor` | Restructure without changing behavior. |
| `code-review` | Review a diff. Bugs and security first, no style noise. |
| `performance-profile` | Something is slow. Measure, fix the top cause, measure again. |
| `error-handling` | Code that can fail. Handle once, at the right layer, with a next step. |

**Security** (`add security`)

| Skill | Use it when |
|---|---|
| `security-check` | Code that touches input, auth, files, secrets, deps. |
| `secrets-hygiene` | Keys and tokens. Keeps them out of code, logs and history; what to do after a leak. |
| `dependency-audit` | Adding a package or fixing advisories. Needed, safe, maintained, pinned. |
| `llm-app-guardrails` | Features that call an LLM. Prompt injection, output validation, cost, timeouts. |

**Git and releases** (`add git`)

| Skill | Use it when |
|---|---|
| `commit-and-pr` | Commit messages and PR descriptions. |
| `resolve-merge-conflict` | A merge or rebase stops. Combine both intents, check for silent conflicts. |
| `git-recovery` | Lost commits, wrong branch, bad merge. Recover without making it worse. |
| `release-notes` | A release. Semver bump and notes users understand. |

**Architecture and data** (`add architecture`)

| Skill | Use it when |
|---|---|
| `write-adr` | A decision that is hard to reverse. One-page Architecture Decision Record. |
| `api-design` | New or changed API. Errors, pagination, versioning, no breaking changes. |
| `database-migration` | Schema or data changes. Zero-downtime, reversible, no long locks. |
| `sql-review` | SQL or ORM queries. Injection, N+1, indexes, transactions. |
| `observability` | Production features. Structured logs, metrics and traces that explain what happened. |

**Frontend** (`add frontend`)

| Skill | Use it when |
|---|---|
| `react-ts-conventions` | React + TypeScript work. |
| `accessibility-audit` | UI work. WCAG 2.2 AA with concrete keyboard, name and contrast checks. |
| `frontend-performance` | Slow pages. LCP, INP, CLS and bundle size, measured. |
| `css-layout-debug` | Broken layout. Debug by inspection, not trial and error. |

**Backend** (`add backend`)

| Skill | Use it when |
|---|---|
| `node-backend-conventions` | Node or TypeScript APIs. Validation, auth, errors, config, shutdown. |
| `python-conventions` | Python code. Typing, structure, errors, packaging, pytest. |

**DevOps** (`add devops`)

| Skill | Use it when |
|---|---|
| `ci-pipeline` | CI workflows. Fast, cached, least-privilege, required before merge. |
| `dockerfile-hardening` | Containers. Small, pinned, multi-stage, non-root images. |

**AI engineering** (`add ai`)

| Skill | Use it when |
|---|---|
| `prompt-engineering` | Prompts for LLM features. Structured, testable, no invented data. |
| `llm-evals` | Changing a prompt or model. Measure on a fixed set instead of one example. |
| `mcp-server` | MCP servers and agent tools. Clear names, strict schemas, safe side effects. |

**Docs** (`add docs`)

| Skill | Use it when |
|---|---|
| `always-make-beautiful-readme` | A README or project intro. Proof before prose, plain human voice, checked before done. |

**Product** (`add product`)

| Skill | Use it when |
|---|---|
| `market-truth-check` | Before building something new. Tries to prove "nobody does this" false with real searches. |

Skills follow the open `SKILL.md` format: a folder with a `SKILL.md` that has `name` and `description` in the frontmatter. The agent reads the description and loads the skill when it fits.

## Prompts

Prompts for the work you repeat. Print one and paste it:

```bash
npx @cybercris/harness-kit prompt fix-bug
```

32 prompts. Placeholders are in `[BRACKETS]`.

| Area | Prompts |
|---|---|
| Plan and build | `new-feature`, `split-task`, `api-endpoint`, `db-migration`, `write-adr`, `explain-codebase` |
| Think and decide | `stress-test-plan`, `decision-matrix`, `interview-me`, `learn-topic`, `tighten-text` |
| Fix and improve | `fix-bug`, `flaky-test`, `performance`, `refactor`, `remove-dead-code`, `tighten-types`, `upgrade-deps` |
| Test and review | `write-tests`, `review`, `security-audit`, `accessibility-audit`, `dependency-audit` |
| Ship and operate | `pr-description`, `release-notes`, `write-readme`, `add-observability`, `incident-postmortem` |
| AI features | `mcp-tool`, `llm-eval-set` |
| Harness upkeep | `rule-from-mistake`, `session-handoff` |

## Commands

| Command | What it does |
|---|---|
| `init` | Creates `AGENTS.md`, entry files, `PROGRESS.md` and skills. Never overwrites your files; adds `@AGENTS.md` to an existing `CLAUDE.md` or `GEMINI.md`. |
| `add <skill or category...>` | Installs more skills, one by one or a whole category. |
| `update` | Refreshes installed skills. Skips files you edited and does not bring back skills you deleted. |
| `list` | Shows skills and prompts. |
| `prompt <name>` | Prints a prompt. |
| `check [--run]` | Validates the harness. Exit code 1 on problems, so it works in CI. With `--run` it also runs the Test, Lint and Typecheck commands from `AGENTS.md`. |

`check` fails when `AGENTS.md` is missing, has leftover `TODO`, has no definition of done, is too long, looks like it contains a secret, or when a skill has broken frontmatter.

`check` also warns when `CLAUDE.md` or `GEMINI.md` hold 5 or more lines of their own next to the import: Codex, Cursor and Antigravity never read them, so those rules belong in `AGENTS.md`.

`check --run` runs each command once without a shell, with a 2-minute limit, and tells you whether it passed, failed (an agent could not tell its own breakage from a red suite) or could not start. Commands with shell syntax (`&&`, `;`, pipes) are skipped, not run. On Windows, `pnpm`, `yarn`, `mvn` and `gradle` are skipped because they need a shell there; `npm` and `npx` work.

Use it in CI:

```yaml
- run: npx @cybercris/harness-kit check
```

## How the harness gets better

1. The agent makes a mistake.
2. You run the `rule-from-mistake` skill (or paste the prompt).
3. One line lands in `AGENTS.md`.
4. The mistake does not come back.

Keep `AGENTS.md` under 100 lines. When it grows, move a topic into a skill. More in [docs/harness-engineering.md](docs/harness-engineering.md).

## Tool support

| Tool | Rules | Skills |
|---|---|---|
| Claude Code | `CLAUDE.md` imports `AGENTS.md` | `.claude/skills` |
| Antigravity | reads `AGENTS.md` directly | `.agents/skills` (it does not read `.gemini/skills`) |
| Gemini CLI (legacy) | `GEMINI.md` imports `AGENTS.md` | `.gemini/skills` |
| Codex, Cursor, Copilot and others | reads `AGENTS.md` directly | copy from `skills/` as needed |

Tested by the author with Claude Code and Antigravity. Gemini CLI stopped serving free and Pro users in June 2026, so it is kept only for people who still run it. Found something that does not work in your tool? Open an issue.

## Recommended companions

Not part of this kit, linked on purpose.

- [i-have-adhd](https://github.com/ayghri/i-have-adhd) by Ayoub G. (MIT): a personal output style that makes replies action-first with numbered steps. It is about how you read, not a project rule, so it is not bundled here. Install it for yourself: `claude plugin marketplace add ayghri/i-have-adhd`, then `claude plugin install i-have-adhd@i-have-adhd`.

## External skills

[docs/external-skills.md](docs/external-skills.md) lists third-party skills we audited: license, pinned commit, and whether they add hooks or telemetry. They are referenced, not bundled.

## Not included on purpose

No company-specific rules, no secrets, no telemetry, no network calls. The CLI only reads your project files and writes the files listed above, plus `.harness/manifest.json`, which records what it installed. It does not write through links that lead outside the project.

## Contributing

Good skills are small, specific and checked by a real run. See [CONTRIBUTING.md](CONTRIBUTING.md). A skill that fixed a mistake your agent kept making is the best kind of pull request.

## Author

Made by [Cristiano Soares](https://www.linkedin.com/in/cybercris/), senior full-stack engineer. If it saved you time, a star helps other devs find it.

## License

MIT
