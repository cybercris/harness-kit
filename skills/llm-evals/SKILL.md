---
name: llm-evals
description: Use when changing a prompt, model, retrieval or agent behavior. Builds a small evaluation set so quality is measured instead of judged by one example.
---

# LLM evals

1. Collect 20 to 50 real inputs, including hard and edge cases and past failures. Remove personal data.
2. For each, write the expected output or a pass rule (exact field values, must mention X, must refuse, valid JSON).
3. Prefer code checks (schema, exact match, contains). Use an LLM judge only for fuzzy qualities, with a written rubric, and spot-check it.
4. Run the set on the current version to get a baseline score, cost and latency.
5. For agents, grade the final state (the file, the record, the message), not the path. Run each case at least 3 times, because one pass can be luck, and record the number of steps. Read some transcripts: a pass can hide a bad path and a fail can be a bad test.
6. Change one thing, run again, compare per case. Look at regressions, not only the average.
7. Add every new production failure to the set.

Never ship a prompt or model change because it looked better on one example. Report score, cost and latency before and after, plus the cases that got worse.
