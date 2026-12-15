import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { run } from '../src/cli.js';
import { check } from '../src/check.js';
import { verifyCommands, resolveCommand } from '../src/verify.js';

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
const has = (d, rel) => fs.existsSync(path.join(d, rel));

async function cli(argv, cwd) {
  const lines = [];
  const original = console.log;
  const code = process.exitCode;
  console.log = (...a) => lines.push(a.join(' '));
  try {
    await run(argv, cwd);
  } finally {
    console.log = original;
    process.exitCode = code;
  }
  return lines.join('\n');
}

const agentsWith = (test = '(none)', lint = '(none)') =>
  `# Project rules\n\nStack: Node\n\n## Commands\n- Test: \`${test}\`\n- Lint: \`${lint}\`\n- Typecheck: \`(none)\`\n- Build: \`(none)\`\n\n## Definition of done\n1. Run the commands.\n\n## Rules\n- one\n`;

// ---- check warns about rules that only one tool can see -------------------------------------

test('check warns when CLAUDE.md keeps rules of its own next to the import', () => {
  const d = tmp();
  write(d, 'AGENTS.md', agentsWith());
  write(d, 'CLAUDE.md', '@AGENTS.md\n\n- Use tabs.\n- Never touch src/legacy.\n- Prefer small commits.\n- Ask before adding dependencies.\n- Write tests first.\n- Keep functions short.\n');
  const w = check(d).warnings.filter((x) => /CLAUDE\.md/.test(x));
  assert.equal(w.length, 1, w.join('\n'));
  assert.match(w[0], /6 lines of its own/);
  assert.match(w[0], /Codex|Cursor|Antigravity/);
});

test('check does not warn for an import-only entry file or a couple of tool-specific lines', () => {
  const d = tmp();
  write(d, 'AGENTS.md', agentsWith());
  write(d, 'CLAUDE.md', '@AGENTS.md\n');
  write(d, 'GEMINI.md', '@AGENTS.md\n\n- Prefer the plan mode.\n- Answer in English.\n');
  assert.deepEqual(check(d).warnings.filter((x) => /lines of its own/.test(x)), []);
});

test('check counts only real text lines: blank lines, headings and the import do not count', () => {
  const d = tmp();
  write(d, 'AGENTS.md', agentsWith());
  write(d, 'CLAUDE.md', '# Claude\n\n@AGENTS.md\n\n## Notes\n\n\n');
  assert.deepEqual(check(d).warnings.filter((x) => /lines of its own/.test(x)), []);
});

// ---- Antigravity reads skills from .agents/skills ---------------------------------------------

test('init --tools antigravity installs skills in .agents/skills and adds no entry file', async () => {
  const d = tmp();
  await cli(['init', '--tools', 'antigravity'], d);
  assert.ok(has(d, '.agents/skills/plan-first/SKILL.md'));
  assert.ok(has(d, 'AGENTS.md'));
  assert.ok(!has(d, 'GEMINI.md'));
  assert.ok(!has(d, '.gemini'));
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(d, '.harness/manifest.json'), 'utf8')).tools, ['antigravity']);
});

test('a default init also sets up Antigravity', async () => {
  const d = tmp();
  await cli(['init'], d);
  for (const rel of ['.claude/skills/plan-first/SKILL.md', '.gemini/skills/plan-first/SKILL.md', '.agents/skills/plan-first/SKILL.md']) {
    assert.ok(has(d, rel), rel);
  }
});

test('check validates skills in .agents/skills', async () => {
  const d = tmp();
  await cli(['init', '--tools', 'antigravity'], d);
  write(d, '.agents/skills/broken/SKILL.md', 'no frontmatter here');
  assert.ok(check(d).problems.some((p) => /broken.SKILL\.md/.test(p)));
});

test('update refreshes Antigravity skills and keeps edits', async () => {
  const d = tmp();
  await cli(['init', '--tools', 'antigravity'], d);
  write(d, '.agents/skills/plan-first/SKILL.md', 'my own version');
  const out = await cli(['update'], d);
  assert.match(out, /kept\s+\.agents\/skills\/plan-first\/SKILL\.md/);
  assert.equal(fs.readFileSync(path.join(d, '.agents/skills/plan-first/SKILL.md'), 'utf8'), 'my own version');
});

// ---- check --run proves the commands in AGENTS.md really work -------------------------------

const script = (d, name, body) => write(d, name, body);

test('verifyCommands runs the Test and Lint commands and reports success', () => {
  const d = tmp();
  script(d, 'ok.js', 'process.exit(0)');
  write(d, 'AGENTS.md', agentsWith('node ok.js', 'node ok.js'));
  const r = verifyCommands(d);
  assert.deepEqual(r.problems, []);
  assert.deepEqual(r.warnings, []);
  assert.equal(r.ran.length, 2);
  assert.ok(r.ran.every((x) => x.ok));
});

test('a command that exits non-zero is a warning: the suite may be red on purpose', () => {
  const d = tmp();
  script(d, 'fail.js', 'process.exit(3)');
  write(d, 'AGENTS.md', agentsWith('node fail.js'));
  const r = verifyCommands(d);
  assert.deepEqual(r.problems, []);
  assert.equal(r.warnings.length, 1);
  assert.match(r.warnings[0], /Test.*exit(ed)? (code )?3/);
  assert.match(r.warnings[0], /red/);
});

test('a command that cannot start is a problem', () => {
  const d = tmp();
  write(d, 'AGENTS.md', agentsWith('definitely-not-a-real-command-xyz --run'));
  const r = verifyCommands(d);
  assert.equal(r.problems.length, 1);
  assert.match(r.problems[0], /Test.*definitely-not-a-real-command-xyz/);
  assert.match(r.problems[0], /not found|cannot start/);
});

test('(none) and TODO placeholders are skipped', () => {
  const d = tmp();
  write(d, 'AGENTS.md', agentsWith('(none)', 'TODO: command that runs the linter'));
  const r = verifyCommands(d);
  assert.deepEqual(r, { problems: [], warnings: [], ran: [] });
});

test('shell syntax is never executed', () => {
  const d = tmp();
  script(d, 'ok.js', 'process.exit(0)');
  script(d, 'touch.js', "require('node:fs').writeFileSync('touched', 'x')");
  write(d, 'AGENTS.md', agentsWith('node ok.js && node touch.js', 'node ok.js; node touch.js'));
  const r = verifyCommands(d);
  assert.equal(r.ran.length, 0);
  assert.equal(r.warnings.length, 2);
  assert.match(r.warnings[0], /not run/);
  assert.ok(!has(d, 'touched'));
});

test('a command that never ends is stopped and reported', () => {
  const d = tmp();
  script(d, 'slow.js', 'setTimeout(() => {}, 60000)');
  write(d, 'AGENTS.md', agentsWith('node slow.js'));
  const r = verifyCommands(d, { timeoutMs: 400 });
  assert.equal(r.warnings.length, 1);
  assert.match(r.warnings[0], /did not finish/);
});

test('without AGENTS.md there is nothing to run', () => {
  assert.deepEqual(verifyCommands(tmp()), { problems: [], warnings: [], ran: [] });
});

test('resolveCommand runs plain programs as they are and npm through node on Windows', () => {
  assert.deepEqual(resolveCommand(['npm', 'test'], 'linux'), { file: 'npm', args: ['test'] });
  assert.deepEqual(resolveCommand(['node', 'a.js'], 'win32'), { file: 'node', args: ['a.js'] });
  const viaNode = resolveCommand(['npm', 'run', 'lint'], 'win32', () => true);
  assert.equal(viaNode.file, process.execPath);
  assert.match(viaNode.args[0], /npm-cli\.js$/);
  assert.deepEqual(viaNode.args.slice(1), ['run', 'lint']);
  assert.match(resolveCommand(['pnpm', 'test'], 'win32').unsupported, /pnpm/);
  assert.match(resolveCommand(['npm', 'test'], 'win32', () => false).unsupported, /npm/);
});

test('check --run prints what ran and checks only when asked', async () => {
  const d = tmp();
  script(d, 'ok.js', 'process.exit(0)');
  write(d, 'AGENTS.md', agentsWith('node ok.js'));
  write(d, 'PROGRESS.md', 'x');
  assert.doesNotMatch(await cli(['check'], d), /ran/);
  const out = await cli(['check', '--run'], d);
  assert.match(out, /ran\s+Test: node ok\.js/);
  assert.match(out, /OK/);
});

test('check --run exits 1 when a command cannot start', async () => {
  const d = tmp();
  write(d, 'AGENTS.md', agentsWith('definitely-not-a-real-command-xyz'));
  write(d, 'PROGRESS.md', 'x');
  const original = process.exitCode;
  const out = await (async () => {
    const lines = [];
    const log = console.log;
    console.log = (...a) => lines.push(a.join(' '));
    try {
      await run(['check', '--run'], d);
      return { text: lines.join('\n'), code: process.exitCode };
    } finally {
      console.log = log;
      process.exitCode = original;
    }
  })();
  assert.equal(out.code, 1);
  assert.match(out.text, /problem\s+Test/);
});

test('--run is only accepted by check', async () => {
  await assert.rejects(() => cli(['init', '--run'], tmp()), /--run/);
});
