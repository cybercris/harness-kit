import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { run } from '../src/cli.js';
import { check } from '../src/check.js';
import { githubRepo, runGh, parseChecks } from '../src/protect.js';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'hk-'));
const NAME = 'Protect main (solo dev)';
const GUARD = 'Protect main history';
const OK = (data) => ({ status: 0, stdout: data === undefined ? '' : JSON.stringify(data), stderr: '' });
const FAIL = (stderr) => ({ status: 1, stdout: '', stderr });
const FORBIDDEN = FAIL('gh: Upgrade to GitHub Pro or make this repository public to enable this feature. (HTTP 403)');

function gitDir(remote) {
  const d = tmp();
  spawnSync('git', ['init', '-q'], { cwd: d });
  if (remote) spawnSync('git', ['remote', 'add', 'origin', remote], { cwd: d });
  return d;
}

/** Fake gh: answers each call from the queue and records what was sent. */
function fakeGh(...answers) {
  const calls = [];
  const gh = (args, input) => {
    calls.push({ args, body: input ? JSON.parse(input) : undefined });
    if (!answers.length) throw new Error(`unexpected gh call: ${args.join(' ')}`);
    return answers.shift();
  };
  return { gh, calls };
}

async function cli(argv, cwd = tmp(), deps = {}) {
  const lines = [];
  const original = console.log;
  console.log = (...a) => lines.push(a.join(' '));
  try {
    await run(argv, cwd, deps);
  } finally {
    console.log = original;
  }
  return lines.join('\n');
}

const types = (body) => body.rules.map((r) => r.type);

test('reads owner/repo from https and ssh GitHub remotes only', () => {
  assert.equal(githubRepo(gitDir('https://github.com/me/app.git')), 'me/app');
  assert.equal(githubRepo(gitDir('git@github.com:me/my.app.git')), 'me/my.app');
  assert.equal(githubRepo(gitDir('ssh://git@github.com/me/app')), 'me/app');
  assert.equal(githubRepo(gitDir('https://gitlab.com/me/app.git')), null);
  assert.equal(githubRepo(gitDir('https://evil.example/github.com/me/app')), null);
  assert.equal(githubRepo(gitDir()), null);
  assert.equal(githubRepo(tmp()), null);
});

test('dry run prints both rulesets and never calls gh', async () => {
  const { gh, calls } = fakeGh();
  const out = await cli(['protect', 'me/app', '--dry-run'], tmp(), { gh });
  assert.equal(calls.length, 0);
  const [guard, review] = JSON.parse(out.slice(out.indexOf('[')));
  // Nobody bypasses this one, so an admin token cannot rewrite history by accident.
  assert.equal(guard.name, GUARD);
  assert.deepEqual(types(guard), ['deletion', 'non_fast_forward']);
  assert.deepEqual(guard.bypass_actors, []);
  assert.equal(review.name, NAME);
  assert.deepEqual(types(review), ['pull_request']);
  assert.equal(review.rules[0].parameters.required_approving_review_count, 0);
  assert.deepEqual(review.bypass_actors, [{ actor_id: 5, actor_type: 'RepositoryRole', bypass_mode: 'always' }]);
  for (const body of [guard, review]) assert.deepEqual(body.conditions.ref_name.include, ['~DEFAULT_BRANCH']);
});

test('creates both rulesets, the history guard first', async () => {
  const { gh, calls } = fakeGh(OK([{ id: 1, name: 'other' }]), OK({ id: 2 }), OK({ id: 3 }));
  const out = await cli(['protect', 'me/app'], tmp(), { gh });
  assert.deepEqual(calls[1].args, ['api', '-X', 'POST', 'repos/me/app/rulesets', '--input', '-']);
  assert.deepEqual([calls[1].body.name, calls[2].body.name], [GUARD, NAME]);
  assert.match(out, /Created/);
});

test('upgrading the old single ruleset adds the guard before loosening it, keeping checks', async () => {
  const existing = { type: 'required_status_checks', parameters: { required_status_checks: [{ context: 'Build' }] } };
  const { gh, calls } = fakeGh(OK([{ id: 7, name: NAME }]), OK({ rules: [existing] }), OK({ id: 8 }), OK({ id: 7 }));
  const out = await cli(['protect'], gitDir('git@github.com:me/app.git'), { gh });
  assert.deepEqual(calls[2].args, ['api', '-X', 'POST', 'repos/me/app/rulesets', '--input', '-']);
  assert.deepEqual(calls[3].args, ['api', '-X', 'PUT', 'repos/me/app/rulesets/7', '--input', '-']);
  assert.deepEqual(types(calls[3].body), ['pull_request', 'required_status_checks']);
  assert.match(out, /Updated .* on me\/app/);
  assert.match(out, /1 status check/);
});

test('--checks adds required status checks with the given job names', async () => {
  const { gh, calls } = fakeGh(OK([]), OK({ id: 1 }), OK({ id: 2 }));
  await cli(['protect', 'me/app', '--checks', 'Build, test linux'], tmp(), { gh });
  const rule = calls[2].body.rules.find((r) => r.type === 'required_status_checks');
  assert.deepEqual(rule.parameters.required_status_checks, [{ context: 'Build' }, { context: 'test linux' }]);
});

test('403 explains the free plan limit', async () => {
  const { gh } = fakeGh(FORBIDDEN);
  await assert.rejects(() => cli(['protect', 'me/app'], tmp(), { gh }), /free plan.*public or upgrade/is);
});

test('other gh errors are reported as they are', async () => {
  const { gh } = fakeGh(FAIL('gh: Not Found (HTTP 404)'));
  await assert.rejects(() => cli(['protect', 'me/app'], tmp(), { gh }), (e) => /404/.test(e.message) && !/free plan/.test(e.message));
});

test('rejects a bad repo, a missing remote and empty checks before calling gh', async () => {
  const { gh, calls } = fakeGh();
  await assert.rejects(() => cli(['protect', 'me/../x'], tmp(), { gh }), /owner\/repo/);
  await assert.rejects(() => cli(['protect', 'me/..'], tmp(), { gh }), /owner\/repo/);
  await assert.rejects(() => cli(['protect'], tmp(), { gh }), /owner\/repo/);
  await assert.rejects(() => cli(['protect', 'me/app', '--checks', ' , '], tmp(), { gh }), /job name/);
  await assert.rejects(() => cli(['protect', 'me/app', '--checks'], tmp(), { gh }), /needs a value/);
  assert.equal(calls.length, 0);
});

test('protect-only options are rejected on other commands', async () => {
  const d = tmp();
  await assert.rejects(() => cli(['init', '--dry-run'], d), /only .*protect/i);
  assert.equal(fs.existsSync(path.join(d, 'AGENTS.md')), false);
});

test('a missing gh binary gives a clear message', () => {
  const res = runGh(['--version'], undefined, { command: 'harness-kit-no-such-binary' });
  assert.notEqual(res.status, 0);
  assert.match(res.stderr, /GitHub CLI/);
});

test('init protects main only after a yes', async () => {
  const d = gitDir('https://github.com/me/app.git');
  const no = fakeGh();
  const questions = [];
  await cli(['init'], d, { gh: no.gh, ask: async (q) => (questions.push(q), '') });
  assert.match(questions[0], /me\/app/);
  assert.equal(no.calls.length, 0);

  const yes = fakeGh(OK([]), OK({ id: 1 }), OK({ id: 2 }));
  const out = await cli(['init'], d, { gh: yes.gh, ask: async () => 'y' });
  assert.equal(yes.calls.length, 3);
  assert.match(out, /Created/);
});

test('init without a terminal only prints the command', async () => {
  const { gh, calls } = fakeGh();
  const out = await cli(['init'], gitDir('https://github.com/me/app.git'), { gh, ask: null });
  assert.equal(calls.length, 0);
  assert.match(out, /harness-kit protect me\/app/);
});

test('init still succeeds when protecting fails', async () => {
  const d = gitDir('https://github.com/me/app.git');
  const { gh } = fakeGh(FORBIDDEN);
  const out = await cli(['init'], d, { gh, ask: async () => 'yes' });
  assert.match(out, /free plan/);
  assert.match(out, /Next: open AGENTS\.md/);
});

test('init says nothing about rulesets without a GitHub remote', async () => {
  const out = await cli(['init'], gitDir(), { ask: async () => assert.fail('must not ask') });
  assert.doesNotMatch(out, /protect/i);
});

test('check warns when the repo has no active branch ruleset', () => {
  const d = gitDir('https://github.com/me/app.git');
  for (const list of [[], [{ target: 'tag', enforcement: 'active' }], [{ target: 'branch', enforcement: 'disabled' }]]) {
    const { gh } = fakeGh(OK(list));
    assert.ok(check(d, { gh }).warnings.some((w) => /me\/app.*harness-kit protect/s.test(w)), JSON.stringify(list));
  }
});

test('check warns when only the old single ruleset exists', () => {
  const d = gitDir('https://github.com/me/app.git');
  const { gh } = fakeGh(OK([{ name: NAME, target: 'branch', enforcement: 'active' }]));
  assert.ok(check(d, { gh }).warnings.some((w) => /force push.*harness-kit protect/s.test(w)));
});

test('check stays quiet when protected, unknown or not on GitHub', () => {
  const d = gitDir('https://github.com/me/app.git');
  const quiet = (dir, gh) => assert.equal(check(dir, { gh }).warnings.some((w) => /ruleset/.test(w)), false);
  quiet(d, fakeGh(OK([{ target: 'branch', enforcement: 'active' }])).gh);
  quiet(d, fakeGh(FORBIDDEN).gh);
  quiet(d, fakeGh(FAIL('gh: To get started with GitHub CLI, please run: gh auth login')).gh);
  quiet(gitDir(), fakeGh().gh);
});

test('--checks keeps the commas inside a matrix job name', () => {
  assert.deepEqual(parseChecks('test (ubuntu-latest, 22),CodeQL Analyze (javascript-typescript)'), [
    'test (ubuntu-latest, 22)',
    'CodeQL Analyze (javascript-typescript)',
  ]);
});

test('running protect again keeps what the user tuned on the review ruleset', async () => {
  const existing = {
    id: 7,
    name: NAME,
    enforcement: 'evaluate',
    bypass_actors: [{ actor_id: 42, actor_type: 'Integration', bypass_mode: 'always' }],
    conditions: { ref_name: { include: ['~DEFAULT_BRANCH', 'refs/heads/release/*'], exclude: [] } },
    rules: [
      { type: 'deletion' },
      { type: 'non_fast_forward' },
      { type: 'required_signatures' },
      { type: 'pull_request', parameters: { required_approving_review_count: 1, require_code_owner_review: true } },
      { type: 'required_status_checks', parameters: { strict_required_status_checks_policy: true, required_status_checks: [{ context: 'Build', integration_id: 15368 }] } },
    ],
  };
  const run = async (args) => {
    const fake = fakeGh(OK([{ id: 7, name: NAME }]), OK(existing), OK({ id: 8 }), OK({ id: 7 }));
    await cli(['protect', 'me/app', ...args], tmp(), { gh: fake.gh });
    return fake.calls[3].body;
  };

  const body = await run([]);
  assert.equal(body.enforcement, 'evaluate');
  assert.deepEqual(body.bypass_actors, existing.bypass_actors);
  assert.deepEqual(body.conditions, existing.conditions);
  // Only the two rules that moved to the guard leave.
  assert.deepEqual(body.rules, existing.rules.slice(2));
  assert.equal(body.id, undefined);

  const checks = (await run(['--checks', 'Build,Lint'])).rules.find((r) => r.type === 'required_status_checks').parameters;
  assert.equal(checks.strict_required_status_checks_policy, true);
  assert.deepEqual(checks.required_status_checks, [{ context: 'Build', integration_id: 15368 }, { context: 'Lint' }]);
});
