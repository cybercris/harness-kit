import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (rel) => fs.readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');
const line = (text, start) => text.split(/\r?\n/).find((l) => l.startsWith(start)) ?? '';

test('AGENTS.md template asks before anything that leaves the repo or costs money', () => {
  const ask = line(read('templates/AGENTS.md'), '- Ask before:');
  for (const action of ['deploying', 'publishing', 'sending messages', 'spending money']) assert.ok(ask.includes(action), `missing: ${action}`);
});

test('AGENTS.md template tells the agent when to stop trying', () => {
  assert.match(read('templates/AGENTS.md'), /After 3 failed attempts at the same problem, stop/);
});

test('llm-app-guardrails covers agents: step limit, policy per action, who approved, one agent first', () => {
  const s = read('skills/llm-app-guardrails/SKILL.md');
  assert.match(s, /maximum number of steps/);
  assert.match(s, /read.*write.*execute/i);
  assert.match(s, /who approved/);
  assert.match(s, /Start with one agent/);
});

test('llm-evals covers agents: final state, repeated runs, transcripts', () => {
  const s = read('skills/llm-evals/SKILL.md');
  assert.match(s, /final state/);
  assert.match(s, /3 times/);
  assert.match(s, /transcript/);
});

test('observability covers LLM calls: a trace with tokens, cost and latency per step', () => {
  const s = read('skills/observability/SKILL.md');
  assert.match(s, /OpenTelemetry GenAI/);
  assert.match(s, /tokens, cost, latency/);
});
