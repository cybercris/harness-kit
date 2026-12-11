---
name: prompt-engineering
description: Use when writing or improving a prompt for an LLM feature or agent (system prompts, extraction, classification, generation). Clear, testable prompts with structured output.
---

# Prompt engineering

1. Write the task in one sentence: input, output, who uses the output.
2. Structure the prompt: role and goal, context, rules, output format, then the input inside clear tags.
3. Ask for structured output (JSON schema or a fixed format) when code reads the result.
4. Give 2 or 3 examples that cover edge cases, not only the happy path. Make sure examples cannot leak into real answers.
5. Say what to do when the input is missing or ambiguous ("return null", "say you do not know"). Never let the model invent missing data.
6. Keep stable instructions first and variable input last, so the prefix can be cached.
7. Test on a fixed set of real inputs (see llm-evals) before and after every change.

Report the prompt, the test set result and the cost per call.
