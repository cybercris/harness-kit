/** Solo-dev branch ruleset for the default branch, applied through the GitHub CLI. */
import { spawnSync } from 'node:child_process';

export const RULESET_NAME = 'Protect main (solo dev)';
const STATUS_CHECKS = 'required_status_checks';

export function runGh(args, input, { command = 'gh', timeout = 30_000 } = {}) {
  const res = spawnSync(command, args, { input, encoding: 'utf8', shell: false, timeout });
  if (res.error) {
    const why = res.error.code === 'ENOENT' ? 'GitHub CLI (gh) not found. Install it from https://cli.github.com' : `GitHub CLI (gh) failed: ${res.error.message}`;
    return { status: 1, stdout: '', stderr: why };
  }
  return res;
}

/** "owner/repo" of the origin remote when it is on github.com, else null. */
export function githubRepo(cwd) {
  const res = spawnSync('git', ['-C', cwd, 'remote', 'get-url', 'origin'], { encoding: 'utf8', shell: false });
  if (res.status !== 0) return null;
  const m = /^(?:https:\/\/(?:[^@/]+@)?github\.com\/|(?:ssh:\/\/)?git@github\.com[:/])([\w.-]+\/[\w.-]+?)(?:\.git)?\/?$/.exec(res.stdout.trim());
  return m ? m[1] : null;
}

/** The repo goes into an API path, so "." and ".." segments are refused. */
function validRepo(repo) {
  return /^[\w.-]+\/[\w.-]+$/.test(repo) && repo.split('/').every((part) => !/^\.+$/.test(part));
}

export function parseChecks(arg) {
  if (arg === undefined) return [];
  // Matrix job names carry commas inside parentheses: "test (ubuntu-latest, 22)".
  const checks = arg.split(/,(?![^()]*\))/).map((s) => s.trim()).filter(Boolean);
  if (!checks.length) throw new Error('--checks needs at least one job name.');
  return checks;
}

export function buildRuleset(checks = []) {
  const rules = [
    { type: 'deletion' },
    { type: 'non_fast_forward' },
    {
      type: 'pull_request',
      parameters: {
        required_approving_review_count: 0,
        dismiss_stale_reviews_on_push: false,
        require_code_owner_review: false,
        require_last_push_approval: false,
        required_review_thread_resolution: false,
        allowed_merge_methods: ['merge', 'squash', 'rebase'],
      },
    },
  ];
  // Status checks only when named: a context that never reports blocks every merge.
  if (checks.length) {
    rules.push({
      type: STATUS_CHECKS,
      parameters: {
        strict_required_status_checks_policy: false,
        do_not_enforce_on_create: false,
        required_status_checks: checks.map((context) => ({ context })),
      },
    });
  }
  return {
    name: RULESET_NAME,
    target: 'branch',
    enforcement: 'active',
    bypass_actors: [{ actor_id: 5, actor_type: 'RepositoryRole', bypass_mode: 'always' }], // Repository admin
    conditions: { ref_name: { include: ['~DEFAULT_BRANCH'], exclude: [] } },
    rules,
  };
}

function api(gh, args, input) {
  const res = gh(['api', ...args], input);
  if (res.status !== 0) {
    const hint = /HTTP 403|upgrade to github/i.test(res.stderr)
      ? '\nA private repo on a free plan cannot use rulesets: make it public or upgrade. On a public repo, check that your gh account is an admin.'
      : '';
    throw new Error(`${res.stderr.trim()}${hint}`);
  }
  return JSON.parse(res.stdout || 'null');
}

/** Creates the ruleset, or updates the one with the same name. Returns a message for the user. */
export function protect({ repo, checks = [], dryRun = false, gh = runGh }) {
  if (!repo || !validRepo(repo)) throw new Error('pass owner/repo, or run inside a clone whose origin is on github.com.');
  const body = buildRuleset(checks);
  if (dryRun) return `Dry run for ${repo}, nothing was changed.\n${JSON.stringify(body, null, 2)}`;

  const base = `repos/${repo}/rulesets`;
  const id = api(gh, [`${base}?includes_parents=false&per_page=100`]).find((r) => r.name === RULESET_NAME)?.id;
  // A re-run without --checks must not silently drop the checks that already gate merges.
  if (id && !checks.length) {
    const kept = api(gh, [`${base}/${id}`]).rules?.find((r) => r.type === STATUS_CHECKS);
    if (kept) body.rules.push(kept);
  }
  api(gh, ['-X', id ? 'PUT' : 'POST', id ? `${base}/${id}` : base, '--input', '-'], JSON.stringify(body));

  const count = body.rules.find((r) => r.type === STATUS_CHECKS)?.parameters.required_status_checks.length ?? 0;
  return `${id ? 'Updated' : 'Created'} "${RULESET_NAME}" on ${repo} (admin bypass, 0 approvals, ${count} status check${count === 1 ? '' : 's'}).`;
}

/** True only when GitHub answered and no active branch ruleset exists. Unknown is not a problem. */
export function hasNoRuleset(repo, gh = (args) => runGh(args, undefined, { timeout: 10_000 })) {
  const res = gh(['api', `repos/${repo}/rulesets`]);
  if (res.status !== 0) return false;
  try {
    return !JSON.parse(res.stdout).some((r) => r.target === 'branch' && r.enforcement === 'active');
  } catch {
    return false;
  }
}
