# harness-kit

**Same model, better results. The difference is the harness.**

`harness-kit` gives your AI coding agent the things around the model that decide whether it ships working code: a short rules file, reusable skills, ready prompts, and a script that checks the setup. Zero dependencies. Works with Claude Code, Gemini CLI, Codex and anything that reads `AGENTS.md`.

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
.gemini/skills/<name>/SKILL.md the same skills for Gemini CLI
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

43 skills in 11 categories. `init` installs the core four (marked ★). Add single skills or a whole category with `add`.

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
| `protect-main` | A new GitHub repo, or "main isn't protected". Applies the solo-dev branch ruleset. |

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
| `init --profile <name>` | `init` plus CI, CodeQL, Dependabot and quality gates. See [Project profiles](#project-profiles). |
| `add <skill or category...>` | Installs more skills, one by one or a whole category. |
| `update` | Refreshes installed skills. Skips files you edited. |
| `list` | Shows skills and prompts. |
| `prompt <name>` | Prints a prompt. |
| `check` | Validates the harness. Exit code 1 on problems, so it works in CI. Warns when the GitHub repo has no branch ruleset. |
| `protect [owner/repo]` | Protects the default branch on GitHub. See below. |

`check` fails when `AGENTS.md` is missing, has leftover `TODO`, has no definition of done, is too long, looks like it contains a secret, or when a skill has broken frontmatter.

Use it in CI:

```yaml
- run: npx @cybercris/harness-kit check
```

## Project profiles

`init --profile` also writes the GitHub automation and quality gates. Each profile includes the one before it.

```bash
npx @cybercris/harness-kit init --profile node-ts --coverage 75
```

| Profile | Adds |
|---|---|
| `base` | CodeQL for the detected language (the workflows themselves when none is detected), Dependabot for GitHub Actions and your package ecosystem, PR and issue templates, secret lines in `.gitignore`. |
| `node-ts` | Typecheck, lint, build and test on Ubuntu and Windows with Node 22 and 24, a dependency guardian (npm: lockfile and `npm audit`), and with `--coverage` a zero-dependency line coverage gate. |
| `web-app` | A security guardian (secrets, tracked `.env`, root containers, `eval`, `shell: true`), an authentication and SSRF checklist, a non-root Dockerfile for plain Node servers. |
| `llm-app` | `lib/llm-guard.mjs` (untrusted-text tags, fetch timeouts, cost log) and a guardrails checklist. |

- Existing files are kept, never overwritten. `.gitignore` only gains lines.
- `init` prints the job names to require. They are stable: `Quality gate` (fails when any quality job fails) and `CodeQL Analyze (<language>)`. Require them with `protect --checks` after they have run once.
- `check` warns when a piece of the chosen profile is missing.
- Node profiles need a `package.json`. CodeQL on a private repo needs GitHub Advanced Security.
- For a key that is public by design, list its file in `.guardianignore`.

## Protect main

A new repo starts with an unprotected `main`. One command adds a ruleset made for a solo developer:

```bash
npx @cybercris/harness-kit protect --dry-run        # print the ruleset, change nothing
npx @cybercris/harness-kit protect                  # apply it to the origin repo
npx @cybercris/harness-kit protect owner/repo --checks "test,build"
```

- `Protect main history`: no branch deletion, no force push, for everyone, admins included. To rewrite history you have to disable it first. It stops accidents, not someone with an admin token, who can remove the ruleset.
- `Protect main (solo dev)`: changes go through a pull request with **0 required approvals**.
- Repository admins bypass the pull request rule and the status checks, so your own pushes are not blocked.
- Status checks are required only when you pass the exact job names with `--checks`. A name that never reports would block every merge. Running again without `--checks` keeps the checks already there.
- Running it again updates those two rulesets instead of adding more, and keeps what you changed on `Protect main (solo dev)`: approvals, extra rules, bypass actors, targets. Run it once to upgrade the single ruleset of earlier versions.
- Needs the [GitHub CLI](https://cli.github.com) signed in as a repo admin. Rulesets on private repos need a paid plan.

`init` offers this step when `origin` is on GitHub. The default answer is no, and without a terminal it only prints the command.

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
| Gemini CLI | `GEMINI.md` imports `AGENTS.md` | `.gemini/skills` |
| Codex and others | reads `AGENTS.md` directly | copy from `skills/` as needed |

Tested by the author with Claude Code and Gemini CLI. Found something that does not work in your tool? Open an issue.

## Recommended companions

Not part of this kit, linked on purpose.

- [i-have-adhd](https://github.com/ayghri/i-have-adhd) by Ayoub G. (MIT): a personal output style that makes replies action-first with numbered steps. It is about how you read, not a project rule, so it is not bundled here. Install it for yourself: `claude plugin marketplace add ayghri/i-have-adhd`, then `claude plugin install i-have-adhd@i-have-adhd`.

## External skills

[docs/external-skills.md](docs/external-skills.md) lists third-party skills we audited: license, pinned commit, and whether they add hooks or telemetry. They are referenced, not bundled.

## Not included on purpose

No company-specific rules, no secrets, no telemetry. The CLI reads your project files and writes the files listed above. The guardian scripts from a profile run in your CI; the dependency guardian calls `npm audit`. The only network calls go to GitHub through your own `gh`: `protect`, and the ruleset warning in `check` when `origin` is on github.com.

## Contributing

Good skills are small, specific and checked by a real run. See [CONTRIBUTING.md](CONTRIBUTING.md). A skill that fixed a mistake your agent kept making is the best kind of pull request.

## Author

Made by [Cristiano Soares](https://www.linkedin.com/in/cybercris/), senior full-stack engineer. If it saved you time, a star helps other devs find it.

## License

MIT
