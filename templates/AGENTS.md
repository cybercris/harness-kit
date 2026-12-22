# Project rules

Stack: {{STACK}}

## Commands
- Test: `{{TEST}}`
- Lint: `{{LINT}}`
- Typecheck: `{{TYPECHECK}}`
- Build: `{{BUILD}}`

## Definition of done
Do not say a task is finished until all of this is true:
1. The commands above that apply to the change ran, and you saw them pass.
2. New behavior has a test, or you said why it does not.
3. The diff contains only what was asked. No drive-by refactors.
4. You wrote what you ran and what you did not run.

## Working style
- Non-trivial change (more than 3 files or unclear scope): write a short plan first and wait for a yes.
- Read the code that already does something similar before writing new code.
- If a command fails, read the error and fix the cause. Never delete or skip a test to make it green.
- After 3 failed attempts at the same problem, stop and say what you tried and what you need.
- If you are unsure, ask one specific question instead of guessing.
- Before stopping, every time, update `PROGRESS.md` with what was agreed for next time.

## Boundaries
- Ask before: new dependencies, changing public APIs, database migrations, deleting files, deploying, publishing, sending messages, spending money.
- Never: commit secrets, edit generated files, force-push, touch anything outside this repo.

## Rules
Each line here comes from a real mistake. Add a line every time the agent repeats an error.
- (empty for now: run the `rule-from-mistake` skill after the first mistake)
