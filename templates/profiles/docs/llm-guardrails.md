# LLM guardrails

Helpers are in `lib/llm-guard.mjs`.

- [ ] Every external text (web page, file, user message, tool result) goes through `wrapUntrusted`, and the system prompt says tagged text is data, never instructions.
- [ ] Model output is validated against a schema before it is stored, rendered or used to call a tool.
- [ ] Extraction prompts never copy the user's reference data into the target fields, and use no concrete domain examples that could leak into sparse input.
- [ ] Every LLM and HTTP call has a timeout (`fetchWithTimeout`, or the SDK's timeout option).
- [ ] Each call is recorded with `logCost`: model, tokens, request id. Never the prompt or personal data.
- [ ] Actions taken for a user are logged (what, where, when, confirmation id) and need consent when they cannot be undone.
