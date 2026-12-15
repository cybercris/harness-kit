import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { run } from '../src/cli.js';
import { check } from '../src/check.js';
import { detectStack } from '../src/detect.js';
import { parseFrontmatter } from '../src/fsutil.js';

const made = [];
const tmp = () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'hk-'));
  made.push(d);
  return d;
};
test.after(() => made.forEach((d) => fs.rmSync(d, { recursive: true, force: true })));

const write = (d, rel, text) => {
  fs.mkdirSync(path.dirname(path.join(d, rel)), { recursive: true });
  fs.writeFileSync(path.join(d, rel), text);
};
const read = (d, rel) => fs.readFileSync(path.join(d, rel), 'utf8');
const has = (d, rel) => fs.existsSync(path.join(d, rel));
const SKILL = '.claude/skills/plan-first/SKILL.md';
const MANIFEST = '.harness/manifest.json';
const BOM = '﻿';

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

/** Returns false where the OS does not allow creating links (Windows without developer mode). */
function link(target, file, type) {
  try {
    fs.symlinkSync(target, file, type);
    return true;
  } catch {
    return false;
  }
}

// --- detection ---

test('a package.json with a BOM is read', () => {
  const d = tmp();
  write(d, 'package.json', `${BOM}{"scripts":{"test":"vitest"}}`);
  assert.equal(detectStack(d).test, 'npm test');
});

test('an unreadable package.json leaves TODO lines and says why', async () => {
  for (const text of ['{ "scripts": {"test":"x"}, }', 'null', '[1]']) {
    const d = tmp();
    write(d, 'package.json', text);
    const out = await cli(['init'], d);
    assert.match(out, /package\.json could not be read/, text);
    assert.match(read(d, 'AGENTS.md'), /- Test: `TODO: command/);
  }
  const d = tmp();
  write(d, 'package.json', '{"scripts":{"test":1}}');
  assert.equal(detectStack(d).test, null);
});

test('bun runs the package scripts, not the bun built-ins', () => {
  const d = tmp();
  write(d, 'package.json', '{"scripts":{"test":"vitest","build":"vite build"}}');
  write(d, 'bun.lock', '');
  assert.equal(detectStack(d).test, 'bun run test');
  assert.equal(detectStack(d).build, 'bun run build');
});

test('the package manager comes from packageManager or a lockfile above', () => {
  const field = tmp();
  write(field, 'package.json', '{"packageManager":"pnpm@9.1.0","scripts":{"test":"x"}}');
  assert.equal(detectStack(field).test, 'pnpm test');
  const mono = tmp();
  write(mono, 'pnpm-lock.yaml', '');
  write(mono, 'package.json', '{}');
  write(mono, 'pnpm-workspace.yaml', 'packages: [packages/*]');
  write(mono, 'packages/a/package.json', '{"scripts":{"test":"x"}}');
  assert.equal(detectStack(path.join(mono, 'packages/a')).test, 'pnpm test');
});

test('gradle without a wrapper and settings-only projects', () => {
  const plain = tmp();
  write(plain, 'build.gradle', '');
  assert.equal(detectStack(plain).test, 'gradle test');
  const settings = tmp();
  write(settings, 'settings.gradle.kts', '');
  write(settings, 'gradlew', '');
  assert.equal(detectStack(settings).test, './gradlew test');
});

test('a package.json with no scripts does not hide the real language', () => {
  const d = tmp();
  write(d, 'package.json', '{"devDependencies":{"husky":"9"}}');
  write(d, 'pyproject.toml', '');
  assert.equal(detectStack(d).stack, 'Python');
});

// --- manifest and update ---

test('init reads a manifest with a BOM or without files', async () => {
  for (const text of [`${BOM}{"files":{}}`, '{}']) {
    const d = tmp();
    write(d, MANIFEST, text);
    await cli(['init'], d);
    assert.ok(has(d, SKILL), text);
  }
});

test('a corrupt manifest is named and nothing is written', async () => {
  const d = tmp();
  write(d, MANIFEST, '<<<<<<< HEAD\n');
  await assert.rejects(() => cli(['init'], d), /\.harness\/manifest\.json is not valid/);
  assert.equal(has(d, 'AGENTS.md'), false);
  await assert.rejects(() => cli(['update'], d), /\.harness\/manifest\.json/);
});

test('update does not bring back a skill you deleted', async () => {
  const d = tmp();
  await cli(['init', '--tools', 'claude'], d);
  fs.rmSync(path.join(d, '.claude/skills/plan-first'), { recursive: true });
  await cli(['update'], d);
  assert.equal(has(d, SKILL), false);
  assert.equal(SKILL in JSON.parse(read(d, MANIFEST)).files, false);
});

test('add uses the tools you already have', async () => {
  const d = tmp();
  await cli(['init', '--tools', 'claude'], d);
  await cli(['add', 'write-tests'], d);
  assert.ok(has(d, '.claude/skills/write-tests/SKILL.md'));
  assert.equal(has(d, '.gemini'), false);
});

test('a skill identical to the shipped one is adopted, not reported as edited', async () => {
  const d = tmp();
  await cli(['init', '--tools', 'claude'], d);
  fs.rmSync(path.join(d, MANIFEST));
  const out = await cli(['add', 'plan-first', '--tools', 'claude'], d);
  assert.doesNotMatch(out, /edited by you/);
  assert.ok(SKILL in JSON.parse(read(d, MANIFEST)).files);
});

// --- writing outside the project ---

test('init does not write through a link that leaves the project', async (t) => {
  const outside = tmp();
  write(outside, 'global.md', 'mine\n');
  const d = tmp();
  if (!link(path.join(outside, 'global.md'), path.join(d, 'CLAUDE.md'))) return t.skip('no symlinks here');
  link(path.join(outside, 'missing.md'), path.join(d, 'GEMINI.md'));
  const out = await cli(['init'], d);
  assert.equal(read(outside, 'global.md'), 'mine\n');
  assert.equal(has(outside, 'missing.md'), false);
  assert.match(out, /points outside the project/);
});

test('skills are not written through a folder link that leaves the project', async () => {
  const outside = tmp();
  const d = tmp();
  if (!link(outside, path.join(d, '.claude'), 'junction')) return;
  const out = await cli(['init', '--tools', 'claude'], d);
  assert.deepEqual(fs.readdirSync(outside), []);
  assert.match(out, /points outside the project/);
});

// --- check ---

const BASE = '# P\n## Definition of done\n## Rules\n';
const flagged = (line) => {
  const d = tmp();
  write(d, 'AGENTS.md', `${BASE}${line}\n`);
  return check(d).problems.some((p) => /secret/.test(p));
};

test('check accepts references and placeholders', () => {
  for (const line of [
    '- api_key: process.env.API_KEY (set in CI)',
    '- api_key = os.getenv("API_KEY")',
    '- api_key: YOUR_API_KEY_HERE',
    'API_KEY=$OPENAI_API_KEY',
    '- password: ********',
    '- GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}',
    '- max_tokens: 100000000',
  ]) assert.equal(flagged(line), false, line);
});

test('check flags literal secrets under common names', () => {
  for (const line of [
    'OPENAI_API_KEY=sk-proj-abcdefgh12345678',
    'DB_PASSWORD=hunter2hunter2',
    '- client_secret: s3cr3tvalue99',
    '"api_key": "abcd1234efgh5678"',
    'GH_TOKEN=abcdefgh12345678',
    '- api_key: os.getenv("API_KEY", "abcd1234efgh5678")',
  ]) assert.equal(flagged(line), true, line);
});

test('a 200-line AGENTS.md is not reported as 201', () => {
  const d = tmp();
  write(d, 'AGENTS.md', `${BASE}${'x\n'.repeat(197)}`);
  assert.deepEqual(check(d).problems, []);
});

test('frontmatter accepts quotes, a BOM and block descriptions', () => {
  const fm = parseFrontmatter(`${BOM}---\nname: "my-skill"\ndescription: >\n  Use when the thing happens\n  and it matters a lot to the user.\n---\nbody`);
  assert.equal(fm.name, 'my-skill');
  assert.equal(fm.description, 'Use when the thing happens and it matters a lot to the user.');
});

test('check follows linked skill folders and survives a file in their place', () => {
  const d = tmp();
  write(d, 'AGENTS.md', BASE);
  write(d, '.gemini/skills', 'not a folder');
  write(d, 'shared/bad/SKILL.md', 'no frontmatter');
  fs.mkdirSync(path.join(d, '.claude/skills'), { recursive: true });
  const linked = link(path.join(d, 'shared/bad'), path.join(d, '.claude/skills/bad'), 'junction');
  const { problems } = check(d);
  if (linked) assert.ok(problems.some((p) => /frontmatter/.test(p)), problems.join());
});

test('check wants the import, unless the entry file is the rules file', () => {
  const d = tmp();
  write(d, 'AGENTS.md', BASE);
  write(d, 'CLAUDE.md', 'See AGENTS.md sometime.\n');
  fs.linkSync(path.join(d, 'AGENTS.md'), path.join(d, 'GEMINI.md'));
  const { warnings } = check(d);
  assert.ok(warnings.some((w) => w.startsWith('CLAUDE.md')));
  assert.equal(warnings.some((w) => w.startsWith('GEMINI.md')), false);
});

// --- arguments ---

test('arguments that would be ignored are refused', async () => {
  const d = tmp();
  await assert.rejects(() => cli(['init', 'sub'], d), /unexpected argument/);
  await assert.rejects(() => cli(['update', '-f'], d), /unknown option/);
  await assert.rejects(() => cli(['init', '--skills', ' '], d), /needs a value/);
  await assert.rejects(() => cli(['init', '--tools', ','], d), /needs a value/);
  await assert.rejects(() => cli(['add', 'constructor'], d), /unknown skill\(s\): constructor/);
  assert.equal(has(d, 'AGENTS.md'), false);
});

test('--option=value works and core is a name you can combine', async () => {
  const d = tmp();
  await cli(['init', '--tools=claude', '--skills=core,write-tests'], d);
  assert.ok(has(d, SKILL));
  assert.ok(has(d, '.claude/skills/write-tests/SKILL.md'));
  assert.equal(has(d, '.gemini'), false);
});

test('init with only codex says that no skills were installed', async () => {
  const d = tmp();
  assert.match(await cli(['init', '--tools', 'codex', '--skills', 'all'], d), /no skills folder/);
});

// --- found by the review of the fixes ---

const rules = (text) => {
  const d = tmp();
  write(d, 'AGENTS.md', `# Rules\n${text}\n`);
  return check(d).problems.filter((p) => /secret/.test(p)).length;
};

test('check still flags everything 0.4.0 flagged', () => {
  for (const line of [
    'password:\n  hunter2hunter2',
    'api_key =\n    "abcd1234efgh5678"',
    'password: "correct horse battery staple"',
    "password: Tr0ub4'dor&3xyz",
    'password: abc"def"ghij1234',
    'password: abc`def12345678',
    'api_key = process.env.KEY ? process.env.KEY : "sk-live-abcdef123456"',
    'password = os.environ["P"] if "P" in os.environ else "hunter2hunter2"',
    'password:="hunter2hunter2"',
    'password: your-Real-Passw0rd-99',
    'password: ...Xk9#mQ2$vL',
    'password: $UPERS3CRET!pass',
  ]) assert.equal(rules(line), 1, line);
});

test('check does not take rule prose and code references for secrets', () => {
  for (const line of [
    '- DB_PASSWORD: required',
    '- `OPENAI_API_KEY`: required',
    '- JWT_SECRET: required, set in .env',
    '- MY_SECRET: stored-in-vault',
    '- DATABASE_PASSWORD=changeme-in-production',
    '- resetPassword: src/pages/reset-password.tsx',
    '- forgotPassword: /auth/forgot-password',
    '- userPassword: Optional[str]',
    '- csrfToken: req.cookies.csrf_v2',
    '- authToken: z.string().min(1)',
    '- next_token: response.items[0].id',
    '- Idempotency-Token: uuid-v4-per-request',
    '- max_token: 100000000',
  ]) assert.equal(rules(line), 0, line);
});

test('init survives a broken AGENTS.md link that leaves the project', async (t) => {
  const root = tmp();
  const d = path.join(root, 'p');
  fs.mkdirSync(d);
  if (!link(path.join(root, 'missing.md'), path.join(d, 'AGENTS.md'))) return t.skip('no symlinks');
  assert.match(await cli(['init'], d), /points outside the project/);
  assert.ok(!has(root, 'missing.md'));
});

test('a chain of links cannot lead a write outside the project', async (t) => {
  const root = tmp();
  const d = path.join(root, 'p');
  fs.mkdirSync(path.join(root, 'out'));
  fs.mkdirSync(d);
  if (!link(path.join('..', 'out'), path.join(d, 'sub'), 'dir')) return t.skip('no symlinks');
  link('x', path.join(d, 'CLAUDE.md'));
  link(path.join('..', 'out', 'one'), path.join(d, 'x'));
  link(path.join('sub', 'two'), path.join(d, 'GEMINI.md'));
  await cli(['init'], d);
  assert.deepEqual(fs.readdirSync(path.join(root, 'out')), []);
});

test('a manifest folder linked outside is refused before anything is written', async (t) => {
  const root = tmp();
  const d = path.join(root, 'p');
  fs.mkdirSync(path.join(root, 'out'));
  fs.mkdirSync(d);
  if (!link(path.join(root, 'out'), path.join(d, '.harness'), 'junction')) return t.skip('no links');
  await assert.rejects(cli(['init'], d), /points outside the project/);
  assert.deepEqual(fs.readdirSync(d), ['.harness']);
});

test('update restores skills when the whole skills folder is absent', async () => {
  const d = tmp();
  await cli(['init', '--tools', 'claude'], d);
  fs.rmSync(path.join(d, '.claude'), { recursive: true });
  await cli(['update'], d);
  assert.ok(has(d, SKILL));
});

test('a leftover lockfile in an unrelated parent folder is ignored', () => {
  const root = tmp();
  write(root, 'package.json', '{}');
  write(root, 'yarn.lock', '');
  write(root, 'proj/package.json', '{"scripts":{"test":"x"}}');
  assert.equal(detectStack(path.join(root, 'proj')).test, 'npm test');
});

test('"." names the current folder and is accepted', async () => {
  const d = tmp();
  await cli(['init', '.'], d);
  assert.ok(has(d, 'AGENTS.md'));
});

test('check sees literals glued to a reference, and accepts a placeholder as default', () => {
  for (const line of [
    'password = $P@ssw0rd123',
    'api_key = ${PREFIX}sk_live_1234567890',
    'secret = process.env.PREFIX + "real_secret_1234"',
  ]) assert.equal(rules(line), 1, line);
  assert.equal(rules('API_KEY = process.env.API_KEY || "<your-api-key>"'), 0);
});

test('a manifest whose "files" is not an object is named', async () => {
  for (const text of ['{"files":"bad"}', '{"files":[1]}', '[]']) {
    const d = tmp();
    write(d, MANIFEST, text);
    await assert.rejects(cli(['init'], d), /\.harness\/manifest\.json is not valid/, text);
    assert.ok(!has(d, 'AGENTS.md'));
  }
});

test('add after a codex-only init does not set up other tools', async () => {
  const d = tmp();
  await cli(['init', '--tools', 'codex'], d);
  await assert.rejects(cli(['add', 'write-tests'], d), /no skills folder/);
  assert.ok(!has(d, '.claude') && !has(d, '.gemini'));
  await cli(['init', '--tools', 'claude'], d);
  await cli(['add', 'write-tests'], d);
  assert.ok(has(d, '.claude/skills/write-tests/SKILL.md') && !has(d, '.gemini'));
});
