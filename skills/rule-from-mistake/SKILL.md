---
name: rule-from-mistake
description: Use when the agent repeated an error, the user corrected it, or a bug came from a wrong assumption. Turns the mistake into one short rule in AGENTS.md.
---

# Rule from mistake

The harness gets better one mistake at a time.

1. State the mistake in one sentence: what you did, and what was expected.
2. Find the cause. Was it a missing rule, a missing command, or missing context?
3. Write ONE rule, in the imperative, specific enough to be checked. Good: "Use `pnpm`, never `npm`". Bad: "Be careful with packages".
4. Check AGENTS.md for an existing rule that already covers it. If yes, sharpen that rule instead of adding a new one.
5. Add the line under "## Rules". Keep AGENTS.md under 100 lines: if it grows, move a topic into a skill.
6. Show the diff and tell the user which rule was added.

Do not add rules for one-off situations or personal taste.
