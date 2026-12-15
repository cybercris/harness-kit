/** Solo-dev branch ruleset for the default branch, applied through the GitHub CLI. */
import { spawnSync } from 'node:child_process';

export const RULESET_NAME = 'Protect main (solo dev)';
/** A bypass covers a whole ruleset, so history gets its own, with no bypass at all. */
export const GUARD_NAME = 'Protect main history';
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

const ruleset = (name, rules, bypass_actors) => ({
  name,
  target: 'branch',
  enforcement: 'active',
  bypass_actors,
  conditions: { ref_name: { include: ['~DEFAULT_BRANCH'], exclude: [] } },
  rules,
});

/** [history guard, review rules]. Admins may bypass the second, nobody the first. */
export function buildRulesets(checks = []) {
  const rules = [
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
  return [
    ruleset(GUARD_NAME, [{ type: 'deletion' }, { type: 'non_fast_forward' }], []),
    ruleset(RULESET_NAME, rules, [{ actor_id: 5, actor_type: 'RepositoryRole', bypass_mode: 'always' }]),
  ];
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

/**
 * The review ruleset is the user's to tune: keep what is on GitHub, add only what is missing.
 * Deletion and force push leave it, because the guard holds them now.
 */
function mergeReview(current, wanted, checks) {
  const rules = (current.rules ?? []).filter((r) => r.type !== 'deletion' && r.type !== 'non_fast_forward');
  if (!rules.some((r) => r.type === 'pull_request')) rules.unshift(wanted.rules.find((r) => r.type === 'pull_request'));
  if (checks.length) {
    const at = rules.findIndex((r) => r.type === STATUS_CHECKS);
    const next = wanted.rules.find((r) => r.type === STATUS_CHECKS);
    const old = rules[at]?.parameters.required_status_checks ?? [];
    const list = checks.map((context) => old.find((c) => c.context === context) ?? { context });
    const parameters = { ...(rules[at] ?? next).parameters, required_status_checks: list };
    rules[at === -1 ? rules.length : at] = { type: STATUS_CHECKS, parameters };
  }
  return {
    name: wanted.name,
    target: wanted.target,
    enforcement: current.enforcement ?? wanted.enforcement,
    bypass_actors: current.bypass_actors ?? wanted.bypass_actors,
    conditions: current.conditions ?? wanted.conditions,
    rules,
  };
}

/** Creates both rulesets, or updates the ones with the same names. Returns a message for the user. */
export function protect({ repo, checks = [], dryRun = false, gh = runGh }) {
  if (!repo || !validRepo(repo)) throw new Error('pass owner/repo, or run inside a clone whose origin is on github.com.');
  let [guard, review] = buildRulesets(checks);
  if (dryRun) return `Dry run for ${repo}, nothing was changed.\n${JSON.stringify([guard, review], null, 2)}`;

  const base = `repos/${repo}/rulesets`;
  const list = api(gh, [`${base}?includes_parents=false&per_page=100`]);
  const id = (name) => list.find((r) => r.name === name)?.id;
  if (id(RULESET_NAME)) review = mergeReview(api(gh, [`${base}/${id(RULESET_NAME)}`]), review, checks);
  // Guard first: an older single ruleset keeps protecting history until the guard exists.
  for (const body of [guard, review]) {
    const found = id(body.name);
    api(gh, ['-X', found ? 'PUT' : 'POST', found ? `${base}/${found}` : base, '--input', '-'], JSON.stringify(body));
  }

  const count = review.rules.find((r) => r.type === STATUS_CHECKS)?.parameters.required_status_checks.length ?? 0;
  const verb = id(RULESET_NAME) ? 'Updated' : 'Created';
  return `${verb} "${GUARD_NAME}" (no force push or deletion, no bypass) and "${RULESET_NAME}" (${count} status check${count === 1 ? '' : 's'}) on ${repo}.`;
}

/** What check should say about the rulesets, or null. Unknown is not a problem. */
export function rulesetProblem(repo, gh = (args) => runGh(args, undefined, { timeout: 10_000 })) {
  const res = gh(['api', `repos/${repo}/rulesets`]);
  if (res.status !== 0) return null;
  try {
    const active = JSON.parse(res.stdout).filter((r) => r.target === 'branch' && r.enforcement === 'active');
    if (!active.length) return 'has no active branch ruleset, so main is not protected';
    const names = active.map((r) => r.name);
    if (names.includes(RULESET_NAME) && !names.includes(GUARD_NAME)) return 'lets admins force push and delete main';
    return null;
  } catch {
    return null;
  }
}
