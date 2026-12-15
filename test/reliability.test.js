import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { run } from '../src/cli.js';
import { check } from '../src/check.js';
import { sha } from '../src/fsutil.js';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'hk-'));
const read = (d, f) => fs.readFileSync(path.join(d, f), 'utf8');
const write = (d, f, text) => fs.writeFileSync(path.join(d, f), text);
const exists = (d, f) => fs.existsSync(path.join(d, f));
const pkg = (d, scripts) => write(d, 'package.json', JSON.stringify({ scripts }));
const SKILL = '.claude/skills/plan-first/SKILL.md';
const MANIFEST = '.harness/manifest.json';

async function cli(argv, cwd) {
  const lines = [];
  const original = console.log;
  console.log = (...a) => lines.push(a.join(' '));
  try {
    await run(argv, cwd);
  } finally {
    console.log = original;
  }
  return lines.join('\n');
}

// --- safe installs ---

test('init --force is rejected and AGENTS.md is left alone', async () => {
  const d = tmp();
  write(d, 'AGENTS.md', '## Rules\n- my rule\n');
  await assert.rejects(() => cli(['init', '--force'], d), /delete .* then run init/i);
  assert.match(read(d, 'AGENTS.md'), /my rule/);
});

test('init adds the import to an existing CLAUDE.md and keeps its content, only once', async () => {
  const d = tmp();
  write(d, 'CLAUDE.md', '# mine');
  await cli(['init'], d);
  await cli(['init'], d);
  assert.equal(read(d, 'CLAUDE.md'), '# mine\n\n@AGENTS.md\n');
});

test('init does not append the import to an entry file that is the rules file', async () => {
  const d = tmp();
  write(d, 'AGENTS.md', '# rules\n');
  fs.linkSync(path.join(d, 'AGENTS.md'), path.join(d, 'CLAUDE.md'));
  await cli(['init'], d);
  assert.equal(read(d, 'AGENTS.md'), '# rules\n');
});

test('add for a tool without a skills folder fails instead of doing nothing', async () => {
  const d = tmp();
  await assert.rejects(() => cli(['add', 'security-check', '--tools', 'codex'], d), /AGENTS\.md/);
  assert.equal(exists(d, MANIFEST), false);
});

// --- portable update ---

test('manifest keys use forward slashes', async () => {
  const d = tmp();
  await cli(['init', '--tools', 'claude'], d);
  const keys = Object.keys(JSON.parse(read(d, MANIFEST)).files);
  assert.ok(keys.includes(SKILL), keys.join());
});

test('update refreshes untouched skills from a manifest written with backslashes', async () => {
  const d = tmp();
  await cli(['init', '--tools', 'claude'], d);
  // An older version of the skill, recorded by the CLI on Windows.
  write(d, SKILL, 'old version\n');
  write(d, MANIFEST, JSON.stringify({ files: { [SKILL.replaceAll('/', '\\')]: sha('old version\n') } }));
  const out = await cli(['update'], d);
  assert.match(out, /updated/);
  assert.notEqual(read(d, SKILL), 'old version\n');
  assert.deepEqual(Object.keys(JSON.parse(read(d, MANIFEST)).files), [SKILL]);
});

test('a CRLF checkout of an untouched skill is not treated as edited', async () => {
  const d = tmp();
  await cli(['init', '--tools', 'claude'], d);
  write(d, SKILL, read(d, SKILL).replace(/\n/g, '\r\n'));
  const out = await cli(['update'], d);
  assert.doesNotMatch(out, /edited by you/);
});

test('update only touches the tools and skills that are installed', async () => {
  const d = tmp();
  await cli(['init', '--tools', 'claude'], d);
  await cli(['add', 'write-tests', '--tools', 'gemini'], d);
  await cli(['update'], d);
  assert.equal(exists(d, '.gemini/skills/plan-first'), false);
  assert.equal(exists(d, '.claude/skills/write-tests'), false);
});

// --- green first run ---

test('the npm placeholder test script is not written as the test command', async () => {
  const d = tmp();
  pkg(d, { test: 'echo "Error: no test specified" && exit 1' });
  await cli(['init'], d);
  assert.match(read(d, 'AGENTS.md'), /- Test: `\(none\)`/);
});

test('a detected stack without test or lint passes check with warnings', async () => {
  const d = tmp();
  pkg(d, {});
  await cli(['init'], d);
  const { problems, warnings } = check(d);
  assert.deepEqual(problems, []);
  assert.ok(warnings.some((w) => /test command/i.test(w)), warnings.join());
  assert.ok(warnings.some((w) => /lint command/i.test(w)), warnings.join());
});

test('an unknown stack still gets TODO placeholders', async () => {
  const d = tmp();
  await cli(['init'], d);
  assert.ok(check(d).problems.some((p) => /TODO/.test(p)));
});

test('check accepts references to environment variables but flags literal secrets', () => {
  const d = tmp();
  const base = '# P\n## Rules\n## Definition of done\n';
  const secrets = (line) => {
    write(d, 'AGENTS.md', `${base}${line}\n`);
    return check(d).problems.filter((p) => /secret/.test(p)).length;
  };
  assert.equal(secrets('- api_key: process.env.API_KEY'), 0);
  assert.equal(secrets('- api_key = `${API_KEY}`'), 0);
  assert.equal(secrets('- password: <your-password>'), 0);
  assert.equal(secrets('- api_key: abcd1234efgh5678'), 1);
  assert.equal(secrets('- api_key: process.env.KEY || "abcd1234efgh5678"'), 1);
});

test('init recognizes an import written as @./AGENTS.md', async () => {
  const d = tmp();
  write(d, 'CLAUDE.md', '@./AGENTS.md\n');
  await cli(['init'], d);
  assert.equal(read(d, 'CLAUDE.md'), '@./AGENTS.md\n');
});
