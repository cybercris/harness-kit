import path from 'node:path';
import fs from 'node:fs';
import { PKG_ROOT, readIfExists, writeFile, listSkills, sha } from './fsutil.js';
import { detectStack } from './detect.js';
import { CATEGORIES } from './categories.js';

export const TOOLS = {
  claude: { skillsDir: '.claude/skills', entry: 'CLAUDE.md' },
  gemini: { skillsDir: '.gemini/skills', entry: 'GEMINI.md' },
  codex: { skillsDir: null, entry: null }, // Codex reads AGENTS.md directly
};

const MANIFEST = '.harness/manifest.json';

function renderAgentsMd(cwd) {
  const tpl = fs.readFileSync(path.join(PKG_ROOT, 'templates', 'AGENTS.md'), 'utf8');
  const s = detectStack(cwd);
  const cmd = (v, fallback) => (v ? v : fallback);
  return tpl
    .replace('{{STACK}}', s.stack || 'TODO: describe the stack in one line')
    .replace('{{TEST}}', cmd(s.test, 'TODO: command that runs the tests'))
    .replace('{{LINT}}', cmd(s.lint, 'TODO: command that runs the linter'))
    .replace('{{TYPECHECK}}', cmd(s.typecheck, '(none)'))
    .replace('{{BUILD}}', cmd(s.build, '(none)'));
}

export function installSkills({ cwd, tools, skills, force }) {
  const manifestPath = path.join(cwd, MANIFEST);
  const manifest = JSON.parse(readIfExists(manifestPath) || '{"files":{}}');
  const report = { written: [], skipped: [], unchanged: [] };
  for (const tool of tools) {
    const dir = TOOLS[tool].skillsDir;
    if (!dir) continue;
    for (const name of skills) {
      const src = fs.readFileSync(path.join(PKG_ROOT, 'skills', name, 'SKILL.md'), 'utf8');
      const rel = path.join(dir, name, 'SKILL.md');
      const dest = path.join(cwd, rel);
      const current = readIfExists(dest);
      const known = manifest.files[rel];
      const untouched = current !== null && known && sha(current) === known;
      if (current !== null && !untouched && !force) {
        report.skipped.push(rel);
        continue;
      }
      if (current === src) {
        manifest.files[rel] = sha(src);
        report.unchanged.push(rel);
        continue;
      }
      writeFile(dest, src);
      manifest.files[rel] = sha(src);
      report.written.push(rel);
    }
  }
  writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
  return report;
}

export function init({ cwd, tools, skills, force }) {
  const out = { created: [], skipped: [], skills: null };
  const agents = path.join(cwd, 'AGENTS.md');
  if (readIfExists(agents) === null || force) {
    writeFile(agents, renderAgentsMd(cwd));
    out.created.push('AGENTS.md');
  } else {
    out.skipped.push('AGENTS.md (already exists, use --force to overwrite)');
  }
  for (const tool of tools) {
    const entry = TOOLS[tool].entry;
    if (!entry) continue;
    const file = path.join(cwd, entry);
    if (readIfExists(file) === null || force) {
      writeFile(file, `@AGENTS.md\n`);
      out.created.push(entry);
    } else {
      out.skipped.push(`${entry} (already exists)`);
    }
  }
  const progress = path.join(cwd, 'PROGRESS.md');
  if (readIfExists(progress) === null) {
    writeFile(progress, fs.readFileSync(path.join(PKG_ROOT, 'templates', 'PROGRESS.md'), 'utf8'));
    out.created.push('PROGRESS.md');
  }
  const chosen = skills.length ? skills : [];
  out.skills = installSkills({ cwd, tools, skills: chosen, force });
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
