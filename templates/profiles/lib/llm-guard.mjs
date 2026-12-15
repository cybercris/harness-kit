/** Guardrails for LLM calls: fenced untrusted input, request timeouts and a cost log. */
import fs from 'node:fs';
import path from 'node:path';

/** Wraps external text in a boundary tag (OWASP LLM01). Say in the system prompt that it is data, never instructions. */
export function wrapUntrusted(label, text) {
  const tag = `UNTRUSTED_${label.toUpperCase().replace(/[^A-Z0-9]+/g, '_')}`;
  // The text must not be able to close its own fence.
  const clean = String(text).replace(/<\s*\/?\s*UNTRUSTED_[^>]*>/gi, '[removed]');
  return `<${tag}>\n${clean}\n</${tag}>`;
}

/** fetch that gives up instead of hanging on a stalled socket. */
export function fetchWithTimeout(url, init = {}, { timeoutMs = 60_000, fetchImpl = fetch } = {}) {
  const timeout = AbortSignal.timeout(timeoutMs);
  const signal = init.signal ? AbortSignal.any([init.signal, timeout]) : timeout;
  return fetchImpl(url, { ...init, signal });
}

/** Appends one JSON line per call. Log counts and ids, never prompts or user data. */
export function logCost(entry, file = 'logs/llm-cost.jsonl') {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.appendFileSync(file, `${JSON.stringify({ at: new Date().toISOString(), ...entry })}\n`);
}
