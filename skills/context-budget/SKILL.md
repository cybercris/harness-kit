---
name: context-budget
description: Use when a session gets long, the agent starts forgetting rules, or a task needs many files. Keeps the context small so the model stays accurate.
---

# Context budget

- Read files in parts. Search first (grep, file names), then open only the lines you need.
- Do not paste whole logs. Keep the first error and the last 20 lines.
- Summarize what you learned from a file in one or two lines, then drop the raw content from your working notes.
- Before a long task, write the plan and key facts to PROGRESS.md, so a new session can continue.
- If you notice you contradict an earlier decision or forgot a rule from AGENTS.md, stop, reread AGENTS.md and PROGRESS.md, and say so.
- Prefer one focused session per task over one session for everything.
- Large outputs (generated files, dumps) go to a file. Read back only what you need.

Report when the session is close to its limit and suggest a handoff with the progress-log skill.
