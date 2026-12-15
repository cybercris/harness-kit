import path from 'node:path';
import fs from 'node:fs';
import { PKG_ROOT, readIfExists, writeFile, listSkills, sha, toLf } from './fsutil.js';
import { detectStack } from './detect.js';
import { CATEGORIES } from './categories.js';

export const TOOLS = {
  claude: { skillsDir: '.claude/skills', entry: 'CLAUDE.md' },
  gemini: { skillsDir: '.gemini/skills', entry: 'GEMINI.md' },
  codex: { skillsDir: null, entry: null }, // Codex reads AGENTS.md directly
};

const MANIFEST = '.harness/manifest.json';

/** Manifest keys always use "/", so a project can move between Windows and Linux. */
export function readManifest(cwd) {
  const raw = JSON.parse(readIfExists(path.join(cwd, MANIFEST)) || '{"files":{}}');
  const files = Object.fromEntries(Object.entries(raw.files).map(([k, v]) => [k.replaceAll('\\', '/'), v]));
  return { ...raw, files };
}

export function writeManifest(cwd, manifest) {
  writeFile(path.join(cwd, MANIFEST), JSON.stringify(manifest, null, 2) + '\n');
}

/** Skill names the manifest lists for one tool, limited to skills this version still ships. */
export function installedSkills(cwd, tool) {
  const dir = TOOLS[tool].skillsDir;
  if (!dir) return [];
  const shipped = listSkills();
  return Object.keys(readManifest(cwd).files)
    .filter((k) => k.startsWith(`${dir}/`))
    .map((k) => k.split('/').at(-2))
    .filter((n) => shipped.includes(n));
}

function renderAgentsMd(cwd) {
  const tpl = fs.readFileSync(path.join(PKG_ROOT, 'templates', 'AGENTS.md'), 'utf8');
  const s = detectStack(cwd);
  const cmd = (v, fallback) => (v ? v : fallback);
  // A known stack without a command is a fact ("none"); an unknown stack is something to fill in.
  const required = (v, fallback) => cmd(v, s.stack ? '(none)' : fallback);
  return tpl
    .replace('{{STACK}}', s.stack || 'TODO: describe the stack in one line')
    .replace('{{TEST}}', required(s.test, 'TODO: command that runs the tests'))
    .replace('{{LINT}}', required(s.lint, 'TODO: command that runs the linter'))
    .replace('{{TYPECHECK}}', cmd(s.typecheck, '(none)'))
    .replace('{{BUILD}}', cmd(s.build, '(none)'));
}

export function installSkills({ cwd, tools, skills, force }) {
  const manifest = readManifest(cwd);
  const report = { written: [], skipped: [], unchanged: [] };
  for (const tool of tools) {
    const dir = TOOLS[tool].skillsDir;
    if (!dir) continue;
    for (const name of skills) {
      const src = fs.readFileSync(path.join(PKG_ROOT, 'skills', name, 'SKILL.md'), 'utf8');
      const rel = path.posix.join(dir, name, 'SKILL.md');
      const dest = path.join(cwd, rel);
      const current = readIfExists(dest);
      const known = manifest.files[rel];
      const untouched = current !== null && known && (sha(current) === known || sha(toLf(current)) === known);
      if (current !== null && !untouched && !force) {
        report.skipped.push(rel);
        continue;
      }
      if (current !== null && toLf(current) === toLf(src)) {
        manifest.files[rel] = sha(toLf(src));
        report.unchanged.push(rel);
        continue;
      }
      writeFile(dest, src);
      manifest.files[rel] = sha(toLf(src));
      report.written.push(rel);
    }
  }
  writeManifest(cwd, manifest);
  return report;
}

/** True when both paths are the same file on disk (symlink or hard link). */
function sameFile(a, b) {
  const x = fs.statSync(a);
  const y = fs.statSync(b);
  return x.ino !== 0 && x.ino === y.ino && x.dev === y.dev;
}

/** Never overwrites user text: creates what is missing and appends the import where needed. */
export function init({ cwd, tools, skills }) {
  const out = { created: [], updated: [], skipped: [], skills: null };
  const agents = path.join(cwd, 'AGENTS.md');
  if (readIfExists(agents) === null) {
    writeFile(agents, renderAgentsMd(cwd));
    out.created.push('AGENTS.md');
  } else {
    out.skipped.push('AGENTS.md (already exists)');
  }
  for (const tool of tools) {
    const entry = TOOLS[tool].entry;
    if (!entry) continue;
    const file = path.join(cwd, entry);
    const text = readIfExists(file);
    if (text === null) {
      writeFile(file, `@AGENTS.md\n`);
      out.created.push(entry);
    } else if (!/@(\.\/)?AGENTS\.md/.test(text) && !sameFile(file, agents)) {
      const eol = text.includes('\r\n') ? '\r\n' : '\n';
      writeFile(file, `${text.replace(/\s*$/, '')}${eol}${eol}@AGENTS.md${eol}`);
      out.updated.push(`${entry} (added @AGENTS.md)`);
    } else {
      out.skipped.push(`${entry} (already exists)`);
    }
  }
  const progress = path.join(cwd, 'PROGRESS.md');
  if (readIfExists(progress) === null) {
    writeFile(progress, fs.readFileSync(path.join(PKG_ROOT, 'templates', 'PROGRESS.md'), 'utf8'));
    out.created.push('PROGRESS.md');
  }
  out.skills = installSkills({ cwd, tools, skills });
  return out;
}

export function resolveSkills(arg) {
  const all = listSkills();
  if (!arg || arg === 'core') return ['plan-first', 'verify-before-done', 'rule-from-mistake', 'progress-log'];
  if (arg === 'all') return all;
  // A category name (e.g. "frontend") expands to all of its skills.
  const wanted = arg
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .flatMap((s) => CATEGORIES[s] ?? [s]);
  const bad = wanted.filter((s) => !all.includes(s));
  if (bad.length) throw new Error(`unknown skill(s): ${bad.join(', ')}. Run "harness-kit list".`);
  return [...new Set(wanted)];
}
