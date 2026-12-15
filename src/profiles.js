/** GitHub automation and quality gates per project profile. Each profile includes the ones before it. */
import fs from 'node:fs';
import path from 'node:path';
import { PKG_ROOT, readIfExists, writeFile } from './fsutil.js';
import { detectStack } from './detect.js';
import { readManifest, writeManifest } from './init.js';

export const PROFILES = ['base', 'node-ts', 'web-app', 'llm-app'];

/** The one job a ruleset needs: it fails when any other job of the workflow did not succeed. */
export const GATE_JOB = 'Quality gate';

const CHECKOUT = 'actions/checkout@v7';
const SETUP_NODE = 'actions/setup-node@v7';
const CODEQL = 'github/codeql-action';

/** detectStack() label to CodeQL language, build mode and Dependabot ecosystem. */
const LANGUAGES = [
  ['Node.js', 'javascript-typescript', 'none', 'npm'],
  ['Python', 'python', 'none', 'pip'],
  ['Go', 'go', 'autobuild', 'gomod'],
  ['Rust', 'rust', 'none', 'cargo'],
  ['Java (Maven)', 'java-kotlin', 'autobuild', 'maven'],
  ['Java/Kotlin (Gradle)', 'java-kotlin', 'autobuild', 'gradle'],
  ['C# (.NET)', 'csharp', 'none', 'nuget'],
];

const template = (...parts) => fs.readFileSync(path.join(PKG_ROOT, 'templates', 'profiles', ...parts), 'utf8');

function packageManager(cwd) {
  const has = (f) => fs.existsSync(path.join(cwd, f));
  if (has('pnpm-lock.yaml')) return { pm: 'pnpm', locked: true };
  if (has('yarn.lock')) return { pm: 'yarn', locked: true };
  if (has('bun.lockb') || has('bun.lock')) return { pm: 'bun', locked: true };
  return { pm: 'npm', locked: has('package-lock.json') || has('npm-shrinkwrap.json') };
}

function codeqlWorkflow(language, buildMode) {
  return `name: codeql

on:
  push:
    branches: [main, master]
  pull_request:
  schedule:
    - cron: '30 12 * * 1'
  workflow_dispatch:

permissions:
  actions: read
  contents: read
  security-events: write

jobs:
  analyze:
    name: CodeQL Analyze (${language})
    runs-on: ubuntu-latest
    timeout-minutes: 30
    steps:
      - uses: ${CHECKOUT}
      - uses: ${CODEQL}/init@v4
        with:
          languages: ${language}
          build-mode: ${buildMode}
          queries: security-extended,security-and-quality
      - uses: ${CODEQL}/analyze@v4
        with:
          category: /language:${language}
`;
}

function dependabotConfig(ecosystems) {
  const entry = (name) => `  - package-ecosystem: ${name}
    directory: /
    schedule:
      interval: weekly
`;
  return `version: 2\nupdates:\n${ecosystems.map(entry).join('')}`;
}

/** Workflow steps that install Node and the dependencies. */
function setupSteps({ pm, locked }, node) {
  const steps = [`      - uses: ${CHECKOUT}`];
  if (pm === 'pnpm' || pm === 'yarn') steps.push('      - run: corepack enable');
  if (pm === 'bun') steps.push('      - uses: oven-sh/setup-bun@v2');
  steps.push(`      - uses: ${SETUP_NODE}\n        with:\n          node-version: ${node}${pm === 'npm' && locked ? '\n          cache: npm' : ''}`);
  return steps;
}

function installStep({ pm, locked, berry }) {
  const yarn = berry ? 'yarn install --immutable' : 'yarn install --frozen-lockfile';
  const command = { npm: locked ? 'npm ci' : 'npm install', pnpm: 'pnpm install --frozen-lockfile', yarn, bun: 'bun install --frozen-lockfile' }[pm];
  return `      - run: ${command}`;
}

function job(id, name, steps, runsOn = 'ubuntu-latest', extra = '') {
  return `  ${id}:\n    name: ${name}\n    runs-on: ${runsOn}\n    timeout-minutes: 20\n${extra}    steps:\n${steps.join('\n')}\n`;
}

function coverageSteps(deps, coverage) {
  const gate = 'node scripts/coverage-gate.mjs';
  const env = `        env:\n          MIN_LINE_COVERAGE: ${coverage}`;
  const from = (command) => [`      - run: ${command}`, `      - run: ${gate} --from coverage/lcov.info\n${env}`];
  if (deps.vitest) return from('npx --no-install vitest run --coverage.enabled --coverage.reporter=lcov');
  if (deps.jest) return from('npx --no-install jest --coverage --coverageReporters=lcov');
  return [`      - run: ${gate}${deps.tsx ? ' -- --import tsx' : ''}\n${env}`];
}

function qualityWorkflow({ manager, stack, deps, coverage, guardian, security }) {
  const run = (command) => command && `      - run: ${command.replace(/^npx /, 'npx --no-install ')}`;
  const jobs = [[
    'test',
    job(
      'test',
      'Test (${{ matrix.os }}, Node ${{ matrix.node }})',
      [...setupSteps(manager, '${{ matrix.node }}'), installStep(manager), run(stack.typecheck), run(stack.lint), run(stack.build), run(stack.test)].filter(Boolean),
      '${{ matrix.os }}',
      '    strategy:\n      fail-fast: false\n      matrix:\n        os: [ubuntu-latest, windows-latest]\n        node: [22, 24]\n',
    ),
  ]];
  if (coverage !== undefined) {
    // Tests may import the build output, so build first, as the test job does.
    const steps = [...setupSteps(manager, 24), installStep(manager), run(stack.build), ...coverageSteps(deps, coverage)];
    jobs.push(['coverage', job('coverage', 'Coverage gate', steps.filter(Boolean))]);
  }
  if (guardian) {
    jobs.push(['dependencies', job('dependencies', 'Dependency guardian', [...setupSteps(manager, 24), '      - run: node scripts/dep-guardian.mjs --strict'])]);
  }
  if (security) {
    jobs.push(['security', job('security', 'Security guardian', [...setupSteps(manager, 24), '      - run: node scripts/security-guardian.mjs'])]);
  }
  const gate = job(
    'gate',
    GATE_JOB,
    [
      "      - if: contains(needs.*.result, 'failure') || contains(needs.*.result, 'cancelled') || contains(needs.*.result, 'skipped')\n        run: exit 1",
      '      - run: echo "All quality jobs passed."',
    ],
    'ubuntu-latest',
    `    needs: [${jobs.map(([id]) => id).join(', ')}]\n    if: always()\n`,
  );
  return `name: quality

on:
  push:
    branches: [main, master]
  pull_request:
  schedule:
    - cron: '0 12 * * 1'
  workflow_dispatch:

permissions:
  contents: read

jobs:
${[...jobs.map(([, text]) => text), gate].join('\n')}`;
}

/** The file "start": "node dist/..." runs: the only server the Dockerfile template knows how to start. */
function builtServer(pkg) {
  const file = /^node\s+(?:\.\/)?(dist\/[\w./-]+\.[cm]?js)$/.exec(pkg.scripts?.start?.trim() ?? '')?.[1];
  return file && !file.includes('..') ? file : null;
}

function dockerfile(server, withGuard) {
  let text = template('docker', 'Dockerfile').replace('dist/server.mjs', server);
  if (withGuard) {
    // The guard lives outside dist/, and logCost needs a folder the node user can write.
    text = text
      .replace('COPY --from=build /app/dist ./dist', 'COPY --from=build /app/dist ./dist\nCOPY --from=build /app/lib ./lib\nRUN mkdir -p logs && chown node:node logs');
  }
  return text;
}

/** What a profile needs in this project. Reads only; throws on options that cannot work. */
export function planProfile(cwd, { profile, coverage }) {
  const level = PROFILES.indexOf(profile);
  if (level === -1) throw new Error(`unknown profile "${profile}". Use: ${PROFILES.join(', ')}`);
  const isNode = level >= 1;
  // A re-run without --coverage must not forget the gate that is already there.
  coverage ??= isNode ? readManifest(cwd).coverage : undefined;
  if (coverage !== undefined && !isNode) throw new Error('--coverage needs --profile node-ts, web-app or llm-app.');
  if (coverage !== undefined && !(coverage >= 0 && coverage <= 100)) throw new Error('--coverage takes a percentage from 0 to 100.');
  const pkgText = readIfExists(path.join(cwd, 'package.json'));
  if (isNode && pkgText === null) throw new Error(`profile ${profile} needs a package.json here. Run "npm init" first, or use --profile base.`);

  let pkg = {};
  try {
    pkg = JSON.parse(pkgText || '{}');
  } catch {
    if (isNode) throw new Error('package.json is not valid JSON.');
  }
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  const stack = detectStack(cwd);
  const found = LANGUAGES.find(([label]) => stack.stack === label || (label === 'Node.js' && stack.stack?.startsWith(label)));
  const [, language, buildMode, ecosystem] = found ?? [null, 'actions', 'none', null];
  const manager = packageManager(cwd);
  const has = (f) => fs.existsSync(path.join(cwd, f));
  manager.berry = manager.pm === 'yarn' && (has('.yarnrc.yml') || /^yarn@(?!1\.)/.test(pkg.packageManager ?? ''));
  const testScript = pkg.scripts?.test;
  // The gate reuses the script's arguments, which only works for one plain node or tsx command.
  const reusable = /^(node|tsx)\s(.*\s)?--test(\s|$)/.test(testScript ?? '') && !/[;&|$`<>]/.test(testScript);
  if (coverage !== undefined && !deps.vitest && !deps.jest && testScript && !testScript.includes('no test specified') && !reusable) {
    throw new Error(`--coverage measures node:test, vitest or jest, and "${testScript}" is none of them.`);
  }

  const files = [];
  const notes = [];
  const add = (file, content) => files.push({ file, content });

  const ownDocker = has('Dockerfile');
  const server = builtServer(pkg);
  // "COPY package*.json" and "npm ci" in the template need package-lock.json itself.
  const newDocker = level >= 2 && !ownDocker && !deps.next && manager.pm === 'npm' && has('package-lock.json') && Boolean(stack.build) && server !== null;
  if (level >= 2 && !ownDocker && !newDocker) {
    notes.push('Dockerfile skipped: the template needs package-lock.json, a "build" script and "start": "node dist/<file>.js".');
  }

  const ecosystems = ['github-actions'];
  if (ecosystem) ecosystems.push(ecosystem === 'npm' && manager.pm === 'bun' ? 'bun' : ecosystem);
  if (ownDocker || newDocker) ecosystems.push('docker');
  if (isNode && (has('pyproject.toml') || has('requirements.txt'))) {
    ecosystems.push('pip');
    notes.push('Python files found: this profile covers Node only. CodeQL, tests and lint for Python are not set up.');
  }

  add('.github/workflows/codeql.yml', codeqlWorkflow(language, buildMode));
  add('.github/dependabot.yml', dependabotConfig(ecosystems));
  add('.github/pull_request_template.md', template('github', 'pull_request_template.md'));
  add('.github/ISSUE_TEMPLATE/bug_report.md', template('github', 'bug_report.md'));
  add('.github/ISSUE_TEMPLATE/feature_request.md', template('github', 'feature_request.md'));

  const gitignore = ['.env', '.env.*', '!.env.example'];
  const jobs = [`CodeQL Analyze (${language})`];

  if (isNode) {
    const guardian = manager.pm === 'npm';
    if (!guardian) notes.push(`Dependency guardian skipped: it audits npm projects, not ${manager.pm}.`);
    if (!stack.test) notes.push('No test script in package.json: the workflow runs no tests. Add one, then add the step to quality.yml.');
    if (coverage !== undefined && deps.vitest && !deps['@vitest/coverage-v8']) notes.push('The coverage job needs @vitest/coverage-v8 in devDependencies.');
    if (guardian && !manager.locked && Object.keys(deps).length) notes.push('Commit a lockfile: the dependency guardian fails without one.');
    gitignore.push('node_modules/', 'coverage/');
    jobs.unshift(GATE_JOB);
    add('.github/workflows/quality.yml', qualityWorkflow({ manager, stack, deps, coverage, guardian, security: level >= 2 }));
    if (coverage !== undefined) add('scripts/coverage-gate.mjs', template('scripts', 'coverage-gate.mjs'));
    if (guardian) add('scripts/dep-guardian.mjs', template('scripts', 'dep-guardian.mjs'));
  }
  if (level >= 2) {
    add('scripts/security-guardian.mjs', template('scripts', 'security-guardian.mjs'));
    add('docs/security-checklist.md', template('docs', 'security-checklist.md'));
    if (newDocker) {
      add('Dockerfile', dockerfile(server, level >= 3));
      if (!has('.dockerignore')) add('.dockerignore', template('docker', 'dockerignore'));
    }
  }
  if (level >= 3) {
    gitignore.push('logs/');
    add('lib/llm-guard.mjs', template('lib', 'llm-guard.mjs'));
    add('lib/llm-guard.d.mts', template('lib', 'llm-guard.d.mts'));
    add('docs/llm-guardrails.md', template('docs', 'llm-guardrails.md'));
  }
  return { profile, coverage, files, gitignore, ecosystems, jobs, notes };
}

function missingIgnoreLines(cwd, wanted) {
  const have = new Set((readIfExists(path.join(cwd, '.gitignore')) ?? '').split('\n').map((l) => l.trim()));
  return wanted.filter((line) => !have.has(line));
}

/** Job names that a workflow on disk really defines: only those are safe to require. */
export function definedJobs(cwd, names) {
  const dir = path.join(cwd, '.github', 'workflows');
  const text = fs.existsSync(dir)
    ? fs.readdirSync(dir).filter((f) => /\.ya?ml$/.test(f)).map((f) => readIfExists(path.join(dir, f))).join('\n')
    : '';
  const defined = new Set(text.split('\n').map((l) => /^\s+name:\s*(.+?)\s*$/.exec(l)?.[1].replace(/^(["'])(.*)\1$/, '$2')));
  return names.filter((n) => defined.has(n));
}

/** Guard scripts the profile ships that an existing quality.yml never runs. */
function unrunScripts(cwd, plan) {
  const workflow = readIfExists(path.join(cwd, '.github', 'workflows', 'quality.yml'));
  if (workflow === null) return [];
  return plan.files
    .map(({ file }) => file)
    .filter((file) => file.startsWith('scripts/') && !workflow.includes(file))
    .map((file) => `.github/workflows/quality.yml does not run ${file}. Add the job, or delete quality.yml and run init again.`);
}

/** Writes what is missing. Existing files are kept; .gitignore only gains lines. */
export function applyProfile(cwd, plan) {
  const out = { created: [], updated: [], kept: [], notes: [...plan.notes] };
  for (const { file, content } of plan.files) {
    const dest = path.join(cwd, file);
    if (fs.existsSync(dest)) {
      out.kept.push(file);
      continue;
    }
    writeFile(dest, content);
    out.created.push(file);
  }

  const missing = missingIgnoreLines(cwd, plan.gitignore);
  if (missing.length) {
    const file = path.join(cwd, '.gitignore');
    const text = readIfExists(file) ?? '';
    const eol = text.includes('\r\n') ? '\r\n' : '\n';
    const before = text && !text.endsWith('\n') ? eol : '';
    writeFile(file, `${text}${before}${missing.join(eol)}${eol}`);
    (text ? out.updated : out.created).push('.gitignore');
  }

  out.notes.push(...unrunScripts(cwd, plan));

  writeManifest(cwd, { ...readManifest(cwd), profile: plan.profile, coverage: plan.coverage });
  out.required = definedJobs(cwd, plan.jobs);
  return out;
}

/** Warnings for pieces of the recorded profile that are gone or incomplete. */
export function checkProfile(cwd) {
  const { profile, coverage } = readManifest(cwd);
  if (!profile) return [];
  let plan;
  try {
    plan = planProfile(cwd, { profile, coverage });
  } catch (err) {
    return [`profile ${profile}: ${err.message}`];
  }
  const warnings = plan.files
    .filter(({ file }) => !fs.existsSync(path.join(cwd, file)))
    .map(({ file }) => `profile ${profile}: ${file} is missing. Run: npx @cybercris/harness-kit init --profile ${profile}`);

  const missing = missingIgnoreLines(cwd, plan.gitignore);
  if (missing.length) warnings.push(`profile ${profile}: .gitignore lacks ${missing.join(', ')}`);

  const dependabot = readIfExists(path.join(cwd, '.github', 'dependabot.yml'));
  if (dependabot !== null) {
    const absent = plan.ecosystems.filter((e) => !new RegExp(`package-ecosystem:\\s*["']?${e}\\b`).test(dependabot));
    if (absent.length) warnings.push(`profile ${profile}: .github/dependabot.yml does not update ${absent.join(', ')}`);
  }

  warnings.push(...unrunScripts(cwd, plan).map((w) => `profile ${profile}: ${w}`));

  const defined = definedJobs(cwd, plan.jobs);
  for (const name of plan.jobs.filter((n) => !defined.includes(n))) {
    warnings.push(`profile ${profile}: no workflow has a job named "${name}". A ruleset that requires it would block every merge.`);
  }
  return warnings;
}
