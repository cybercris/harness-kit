#!/usr/bin/env node
/**
 * Zero-dependency line coverage gate.
 *
 *   node scripts/coverage-gate.mjs [--min 75] [-- <extra node flags, e.g. --import tsx>]
 *   node scripts/coverage-gate.mjs --from coverage/lcov.info   (report already written by vitest, jest or c8)
 *
 * The threshold also comes from MIN_LINE_COVERAGE. Node only measures files the tests load.
 * The flags and paths of a "node --test ..." or "tsx --test ..." test script are reused.
 */
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';

const argv = process.argv.slice(2);
const dash = argv.indexOf('--');
const own = dash === -1 ? argv : argv.slice(0, dash);
const extra = dash === -1 ? [] : argv.slice(dash + 1);
const option = (name) => (own.includes(name) ? own[own.indexOf(name) + 1] : undefined);

const min = Number(option('--min') ?? process.env.MIN_LINE_COVERAGE ?? 75);
const report = option('--from') ?? 'coverage/lcov.info';

/** Arguments of the project's test script, so the gate measures the same tests "npm test" runs. */
function testArgs() {
  let script = '';
  try {
    script = JSON.parse(fs.readFileSync('package.json', 'utf8')).scripts?.test ?? '';
  } catch {
    return [];
  }
  const words = (script.match(/"[^"]*"|'[^']*'|\S+/g) ?? []).map((w) => w.replace(/^(["'])(.*)\1$/, '$2'));
  if (!['node', 'tsx'].includes(words[0]) || !words.includes('--test')) return [];
  // The gate sets its own reporters: Node needs one destination for each.
  const rest = words.slice(1).filter((w, i, all) => !/^--test-reporter(-destination)?(=|$)/.test(w) && !/^--test-reporter(-destination)?$/.test(all[i - 1] ?? ''));
  return [...(words[0] === 'tsx' ? ['--import', 'tsx'] : []), ...rest.filter((w) => w !== '--test')];
}

if (!option('--from')) {
  fs.mkdirSync('coverage', { recursive: true });
  const res = spawnSync(
    process.execPath,
    [...extra, '--test', '--experimental-test-coverage', '--test-reporter=spec', '--test-reporter-destination=stdout',
      '--test-reporter=lcov', `--test-reporter-destination=${report}`, ...testArgs()],
    { stdio: 'inherit', shell: false },
  );
  if (res.status !== 0) process.exit(res.status || 1);
}

if (!fs.existsSync(report)) {
  console.error(`Coverage gate: ${report} was not written.`);
  process.exit(1);
}

const TEST_FILE = /(\.(test|spec)\.[cm]?[jt]sx?$)|(^|\/)(tests?|__tests__|node_modules)\//;
let file = '';
let found = 0;
let hit = 0;
for (const line of fs.readFileSync(report, 'utf8').split(/\r?\n/)) {
  if (line.startsWith('SF:')) file = line.slice(3).replaceAll('\\', '/');
  else if (TEST_FILE.test(file)) continue;
  else if (line.startsWith('LF:')) found += Number(line.slice(3));
  else if (line.startsWith('LH:')) hit += Number(line.slice(3));
}

// No measured line is a broken setup, not 100%.
const pct = found ? (hit / found) * 100 : 0;
const passed = found > 0 && pct >= min;
const summary = `Coverage gate: ${pct.toFixed(2)}% of lines (${hit}/${found}), minimum ${min}%: ${passed ? 'PASS' : 'FAIL'}`;
console.log(summary);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${summary}\n`);
process.exit(passed ? 0 : 1);
