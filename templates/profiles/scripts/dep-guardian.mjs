#!/usr/bin/env node
/**
 * Dependency and supply-chain guardian (npm): lockfile, Dependabot config and `npm audit`.
 * Run with --strict to exit 1 on a finding. Outdated packages are left to Dependabot.
 */
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';

const read = (file) => {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch {
    return '';
  }
};

const pkg = JSON.parse(read('package.json') || '{}');
const hasDeps = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies, ...pkg.optionalDependencies }).length > 0;
const hasLock = ['package-lock.json', 'npm-shrinkwrap.json'].some((f) => fs.existsSync(f));
const problems = [];
let audit = 'no dependencies to audit';

if (!/package-ecosystem:\s*["']?npm\b/.test(read('.github/dependabot.yml'))) {
  problems.push('.github/dependabot.yml does not update npm packages.');
}

if (hasDeps && !hasLock) {
  problems.push('No lockfile (package-lock.json): installs are not reproducible and cannot be audited.');
  audit = 'not run';
} else if (hasDeps) {
  // npm is a .cmd file on Windows, which only cmd.exe can start. The arguments are fixed.
  const [command, prefix] = process.platform === 'win32' ? ['cmd.exe', ['/d', '/s', '/c', 'npm.cmd']] : ['npm', []];
  const res = spawnSync(command, [...prefix, 'audit', '--json'], { encoding: 'utf8', shell: false, timeout: 120_000, maxBuffer: 20 * 1024 * 1024 });
  let counts;
  try {
    counts = JSON.parse(res.stdout).metadata.vulnerabilities;
  } catch {
    /* reported below */
  }
  if (!counts) {
    problems.push('npm audit returned no result, so advisories are unknown. Check the network and run it again.');
    audit = 'failed';
  } else {
    audit = `critical=${counts.critical} high=${counts.high} moderate=${counts.moderate} low=${counts.low}`;
    if (counts.critical || counts.high) problems.push(`npm audit: ${counts.critical} critical and ${counts.high} high advisories.`);
  }
}

const report = [
  `## Dependency guardian: ${problems.length ? 'ACTION REQUIRED' : 'PASS'}`,
  `- Advisories: ${audit}`,
  ...problems.map((p) => `- ${p}`),
].join('\n');
console.log(report);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${report}\n`);
process.exit(problems.length && process.argv.includes('--strict') ? 1 : 0);
