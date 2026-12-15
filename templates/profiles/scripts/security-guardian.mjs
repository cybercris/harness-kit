#!/usr/bin/env node
/**
 * Deterministic security guardian over git-tracked files. No network, no dependencies.
 * Exit 1 on CRITICAL or HIGH. Paths listed in .guardianignore (one per line, # comments) skip the
 * content rules, for keys that are public by design. A tracked .env is reported regardless. It does not replace CodeQL or docs/security-checklist.md.
 */
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';

const ls = spawnSync('git', ['ls-files', '-z'], { encoding: 'utf8', shell: false, maxBuffer: 20 * 1024 * 1024 });
if (ls.status !== 0) {
  console.error('Security guardian: not a git repository, nothing was scanned.');
  process.exit(1);
}

const SELF = 'scripts/security-guardian.mjs';
const SOURCE = /\.[cm]?[jt]sx?$/;
const TEST_FILE = /(\.(test|spec)\.[cm]?[jt]sx?$)|(^|\/)(tests?|__tests__)\//;
const SECRETS = [
  ['Google API key', /\bAIza[0-9A-Za-z_-]{35}\b/],
  ['OpenAI or Anthropic key', /\bsk-(?:ant-|proj-)?[A-Za-z0-9_-]{32,}/],
  ['GitHub token', /\b(?:gh[pousr]_|github_pat_)[A-Za-z0-9_]{30,}/],
  ['AWS access key', /\bAKIA[0-9A-Z]{16}\b/],
  ['Slack token', /\bxox[abprs]-[A-Za-z0-9-]{20,}/],
  ['private key', /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/],
];

const findings = [];
const add = (severity, where, title) => findings.push({ severity, where, title });
const read = (file) => {
  try {
    const text = fs.readFileSync(file, 'utf8');
    return text.length > 500_000 || text.includes('\0') ? '' : text;
  } catch {
    return '';
  }
};

const files = ls.stdout.split('\0').filter(Boolean);
const allowed = new Set(read('.guardianignore').split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#')));
for (const file of files) {
  if (/(^|\/)\.env($|\.(?!example$|sample$|template$))/.test(file)) add('CRITICAL', file, 'environment file is tracked by git');
  if (file === SELF || allowed.has(file)) continue;
  const text = read(file);
  text.split(/\r?\n/).forEach((line, i) => {
    const where = `${file}:${i + 1}`;
    for (const [name, pattern] of SECRETS) {
      const hit = pattern.exec(line);
      // Never print the value: CI logs are public on public repos.
      if (hit && !/example|placeholder|your[_-]?key|x{6}/i.test(hit[0])) add('CRITICAL', where, `possible ${name}. Rotate it, then remove it`);
    }
    if (!SOURCE.test(file) || TEST_FILE.test(file) || /^\s*(\/\/|\*|\/\*)/.test(line)) return;
    if (/(^|[^.\w$])eval\s*\(|\bnew Function\s*\(/.test(line)) add('HIGH', where, 'eval or new Function');
    if (/(^|[{,])\s*shell\s*:\s*true\b/.test(line)) add('HIGH', where, 'child process with shell: true (command injection)');
    if (/\.listen\([^)]*['"]0\.0\.0\.0['"]/.test(line)) add('MEDIUM', where, 'listens on every interface: require authentication on /api/*');
  });
  if (SOURCE.test(file) && !TEST_FILE.test(file) && /from ['"](openai|@anthropic-ai\/sdk|@google\/genai)['"]/.test(text) && !/timeout|AbortSignal|signal/.test(text)) {
    add('MEDIUM', file, 'LLM client without a timeout');
  }
}

if (!/^(\*\*\/|\/)?\.env\*?\r?$/m.test(read('.gitignore'))) add('HIGH', '.gitignore', 'does not ignore .env');

for (const file of files.filter((f) => /(^|\/)Dockerfile$/.test(f))) {
  const last = read(file).split(/^\s*FROM\s/m).at(-1);
  const user = [...last.matchAll(/^\s*USER\s+(\S+)/gm)].at(-1)?.[1];
  if (!user || /^(root|0)(:|$)/.test(user)) add('HIGH', file, 'final image runs as root: add a non-root USER');
  if (/^\s*(CMD|ENTRYPOINT)\b.*\bnpx\b/m.test(last)) add('HIGH', file, 'starts with npx: build first, then run with node');
}

const blocking = findings.filter((f) => f.severity !== 'MEDIUM');
const report = [
  `## Security guardian: ${blocking.length ? 'FAIL' : 'PASS'} (${files.length} tracked files)`,
  ...findings.map((f) => `- ${f.severity} ${f.where}: ${f.title}`),
].join('\n');
console.log(report);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${report}\n`);
process.exit(blocking.length ? 1 : 0);
