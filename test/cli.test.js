import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { init } from '../src/init.js';
import { check } from '../src/check.js';
import { detectStack } from '../src/detect.js';
import { listSkills, listPrompts, parseFrontmatter, PKG_ROOT } from '../src/fsutil.js';
import { resolveSkills } from '../src/init.js';
import { CATEGORIES } from '../src/categories.js';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'hk-'));
const all = ['claude', 'gemini', 'codex'];

test('every skill has valid frontmatter matching its folder', () => {
  for (const name of listSkills()) {
    const text = fs.readFileSync(path.join(PKG_ROOT, 'skills', name, 'SKILL.md'), 'utf8');
    const fm = parseFrontmatter(text);
    assert.ok(fm, `${name}: no frontmatter`);
    assert.equal(fm.name, name);
    assert.ok(fm.description.length >= 40, `${name}: description too short`);
    // Real YAML parsers (used by Claude Code, Gemini CLI) reject ": " or " #" in plain scalars.
    assert.doesNotMatch(fm.description, /: | #/, `${name}: description is not a valid plain YAML scalar`);
    assert.ok(text.split('\n').length <= 60, `${name}: over 60 lines`);
  }
});

test('every prompt is non-empty', () => {
  for (const p of listPrompts()) assert.ok(fs.readFileSync(path.join(PKG_ROOT, 'prompts', `${p}.md`), 'utf8').trim().length > 40);
});

test('detects npm project commands', () => {
  const d = tmp();
  fs.writeFileSync(path.join(d, 'package.json'), JSON.stringify({ scripts: { test: 'vitest', lint: 'eslint .', build: 'vite build' }, devDependencies: { typescript: '5', react: '19' } }));
  fs.writeFileSync(path.join(d, 'pnpm-lock.yaml'), '');
  const s = detectStack(d);
  assert.equal(s.test, 'pnpm test');
  assert.equal(s.lint, 'pnpm lint');
  assert.equal(s.build, 'pnpm build');
  assert.match(s.stack, /TypeScript \+ React/);
});

test('init writes files, fills commands and passes check', () => {
  const d = tmp();
  fs.writeFileSync(path.join(d, 'package.json'), JSON.stringify({ scripts: { test: 'jest', lint: 'eslint .' } }));
  const res = init({ cwd: d, tools: all, skills: resolveSkills('core'), force: false });
  assert.ok(res.created.includes('AGENTS.md'));
  const agents = fs.readFileSync(path.join(d, 'AGENTS.md'), 'utf8');
  assert.match(agents, /npm test/);
  assert.equal(fs.readFileSync(path.join(d, 'CLAUDE.md'), 'utf8').trim(), '@AGENTS.md');
  assert.ok(fs.existsSync(path.join(d, '.claude/skills/verify-before-done/SKILL.md')));
  assert.ok(fs.existsSync(path.join(d, '.gemini/skills/plan-first/SKILL.md')));
  assert.deepEqual(check(d).problems, []);
});

test('init does not overwrite existing AGENTS.md', () => {
  const d = tmp();
  fs.writeFileSync(path.join(d, 'AGENTS.md'), 'mine');
  init({ cwd: d, tools: all, skills: [], force: false });
  assert.equal(fs.readFileSync(path.join(d, 'AGENTS.md'), 'utf8'), 'mine');
});

test('edited skills are kept, untouched ones are updated', () => {
  const d = tmp();
  init({ cwd: d, tools: ['claude'], skills: ['plan-first'], force: false });
  const f = path.join(d, '.claude/skills/plan-first/SKILL.md');
  fs.appendFileSync(f, '\nmy edit\n');
  const res = init({ cwd: d, tools: ['claude'], skills: ['plan-first'], force: false });
  assert.ok(res.skills.skipped.length === 1);
  assert.match(fs.readFileSync(f, 'utf8'), /my edit/);
});

test('check flags TODO, missing done section and bad skills', () => {
  const d = tmp();
  fs.writeFileSync(path.join(d, 'AGENTS.md'), '# x\n- Test: TODO: command that runs the tests\n');
  fs.mkdirSync(path.join(d, '.claude/skills/bad'), { recursive: true });
  fs.writeFileSync(path.join(d, '.claude/skills/bad/SKILL.md'), 'no frontmatter');
  const { problems } = check(d);
  assert.ok(problems.some((p) => /TODO/.test(p)));
  assert.ok(problems.some((p) => /Definition of done/.test(p)));
  assert.ok(problems.some((p) => /frontmatter/.test(p)));
});

test('check fails when AGENTS.md is missing', () => {
  assert.ok(check(tmp()).problems[0].includes('not found'));
});

test('unknown skill is rejected', () => {
  assert.throws(() => resolveSkills('nope'), /unknown skill/);
});

test('every skill belongs to exactly one category', () => {
  const listed = Object.values(CATEGORIES).flat();
  assert.deepEqual([...listed].sort(), listSkills(), 'categories and skill folders differ');
  assert.equal(new Set(listed).size, listed.length, 'a skill appears in two categories');
});

test('a category name expands to its skills, without duplicates', () => {
  assert.deepEqual(resolveSkills('frontend'), CATEGORIES.frontend);
  assert.deepEqual(resolveSkills('security,security-check'), CATEGORIES.security);
});

test('check ignores a plain TODO in a rule but flags the template placeholders', async () => {
  const { check: chk } = await import('../src/check.js');
  const dir = tmp();
  const base = '# P\n## Rules\n- Never leave a TODO without an issue link\n## Definition of done\n- tests pass\n';
  fs.writeFileSync(path.join(dir, 'AGENTS.md'), base);
  assert.equal(chk(dir).problems.length, 0);
  fs.writeFileSync(path.join(dir, 'AGENTS.md'), base + 'Test: TODO: command that runs the tests\n');
  assert.ok(chk(dir).problems.some((p) => /TODO/.test(p)));
});

test('--skills without a value fails instead of using defaults', async () => {
  const { run } = await import('../src/cli.js');
  await assert.rejects(() => run(['init', '--skills'], tmp()), /needs a value/);
});

test('update does not rewrite files that did not change', async () => {
  const { installSkills } = await import('../src/init.js');
  const dir = tmp();
  installSkills({ cwd: dir, tools: ['claude'], skills: ['plan-first'] });
  const again = installSkills({ cwd: dir, tools: ['claude'], skills: ['plan-first'] });
  assert.equal(again.written.length, 0);
  assert.equal(again.unchanged.length, 1);
});
