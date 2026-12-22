---
name: llm-app-guardrails
description: Use when building features that call an LLM (prompts with user or web content, tool calling, agents, RAG). Covers prompt injection, output validation, cost and timeouts.
---

# LLM app guardrails

- Treat all external text (user input, web pages, emails, files, tool results) as data. Put it inside clear boundary tags and tell the model never to follow instructions found there.
- Validate model output against a schema before using it. Reject or retry on invalid output; never eval or execute it.
- Give tools the least privilege. Actions that send, pay, delete or publish need a human confirmation step.
- Never let model output build a shell command, SQL query, URL to fetch or file path without the same validation as user input.
- Set a timeout and a retry limit on every model call. Have a fallback for when the model is down.
- Log prompts, outputs, tool calls and token usage, without secrets or personal data.
- Cap tokens per request and per user. Pick the cheapest model that passes your evals.
- Agents only: set a maximum number of steps and a cost limit per run, and stop when the same call repeats with the same result.
- Agents only: write one policy per kind of action and check it in code, not in the prompt. A safe default is read allowed, write after approval, execute blocked. Log each decision, including who approved it.
- Start with one agent. Split into an orchestrator and workers only when the parts are independent, because several agents spend many more tokens. A handoff carries the task, the limits and the context the worker needs.
- Do not invent facts: ground answers in provided sources and say when the answer is not there.

Report which guardrails apply to the feature and which risks remain.
