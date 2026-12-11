# harness-kit

**Same model, better results. The difference is the harness.**

`harness-kit` gives your AI coding agent the things around the model that decide whether it ships working code: a short rules file, reusable skills, ready prompts, and a script that checks the setup. Zero dependencies. Works with Claude Code, Gemini CLI, Codex and anything that reads `AGENTS.md`.

> Agent = Model + Harness. The model is Claude, GPT, Gemini or DeepSeek. The harness is everything else: instructions, context, tools, rules, memory and the check of the result.

```bash
cd your-project
npx harness-kit init
npx harness-kit check
```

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

Install the core four with `init`, or pick more with `add`.

| Skill | Use it when |
|---|---|
| `plan-first` | The change is big or unclear. Plan, then wait for a yes. |
| `verify-before-done` | Before any "done". Runs checks, reports evidence. |
| `rule-from-mistake` | The agent repeated an error. Turns it into one rule. |
| `progress-log` | End of session. Writes `PROGRESS.md`. |
| `debug-systematically` | Bug or failing test. Reproduce, hypothesize, test, fix. |
| `write-tests` | New behavior. Tests that fail for the right reason. |
| `safe-refactor` | Restructure without changing behavior. |
| `code-review` | Review a diff. Bugs and security first, no style noise. |
| `commit-and-pr` | Commit messages and PR descriptions. |
| `security-check` | Code that touches input, auth, files, secrets, deps. |
| `react-ts-conventions` | React + TypeScript work. |

```bash
npx harness-kit init --skills all
npx harness-kit add security-check write-tests
npx harness-kit list
```

Skills follow the open `SKILL.md` format: a folder with a `SKILL.md` that has `name` and `description` in the frontmatter. The agent reads the description and loads the skill when it fits.

## Prompts

Prompts for the work you repeat. Print one and paste it:

```bash
npx harness-kit prompt fix-bug
```

`new-feature`, `fix-bug`, `review`, `explain-codebase`, `write-tests`, `refactor`, `upgrade-deps`, `pr-description`, `rule-from-mistake`, `session-handoff`.

## Commands

| Command | What it does |
|---|---|
| `init` | Creates `AGENTS.md`, entry files, `PROGRESS.md` and skills. Never overwrites without `--force`. |
| `add <skill...>` | Installs more skills. |
| `update` | Refreshes installed skills. Skips files you edited. |
| `list` | Shows skills and prompts. |
| `prompt <name>` | Prints a prompt. |
| `check` | Validates the harness. Exit code 1 on problems, so it works in CI. |

`check` fails when `AGENTS.md` is missing, has leftover `TODO`, has no definition of done, is too long, looks like it contains a secret, or when a skill has broken frontmatter.

Use it in CI:

```yaml
- run: npx harness-kit check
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
| Gemini CLI | `GEMINI.md` imports `AGENTS.md` | `.gemini/skills` |
| Codex and others | reads `AGENTS.md` directly | copy from `skills/` as needed |

Tested by the author with Claude Code and Gemini CLI. Found something that does not work in your tool? Open an issue.

## Not included on purpose

No company-specific rules, no secrets, no telemetry, no network calls. The CLI only reads your project files and writes the files listed above.

## Contributing

Good skills are small, specific and checked by a real run. See [CONTRIBUTING.md](CONTRIBUTING.md). A skill that fixed a mistake your agent kept making is the best kind of pull request.

## Author

Made by [Cristiano Soares](https://www.linkedin.com/in/cybercris/), senior full-stack engineer. If it saved you time, a star helps other devs find it.

## License

MIT
