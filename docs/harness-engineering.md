# Harness engineering in practice

An agent is a model plus a harness. You usually cannot change the model. You can change the harness, and that is where most of the gain is.

## What belongs in the harness

- **Rules file.** What the agent must always know: commands, boundaries, conventions. Short, because every line is read every time.
- **Context.** Code, docs and history loaded when relevant, not all at once.
- **Tools.** What the agent can run. Fewer, well described tools beat many vague ones.
- **Verification.** Tests, lint, typecheck and build, run by the agent before it claims success.
- **Memory.** A file the next session reads, because the chat will not be there.
- **Loop.** Plan, execute, verify, fix, with a limit so it does not spin forever.

## Rules that earn their place

A rule is worth keeping if it:
1. Came from a real mistake.
2. Can be checked by looking at a diff.
3. Is not already enforced by a linter or a test.

Bad: "Write clean code." Good: "Use `pnpm`, never `npm`." Good: "Do not edit `src/generated/`."

## Keep it short

Long rules files get skimmed, by models too. Aim for under 100 lines. Put topic-specific guidance in skills: the agent reads a skill's description and loads it only when it applies.

## Phases for bigger work

Split large work into phases. For each phase, write what must be running at the end before you start the next. This is the same idea as a definition of done, applied to a whole project.

## Measuring

Keep a note of mistakes per week. If a mistake type repeats after you added a rule, the rule is too vague. Make it checkable or move it into a test.
