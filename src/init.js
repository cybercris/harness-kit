import path from 'node:path';
import fs from 'node:fs';
import { PKG_ROOT, readIfExists, writeFile, listSkills, sha, toLf, stripBom, sameFile, leavesProject } from './fsutil.js';
import { detectStack } from './detect.js';
import { CATEGORIES } from './categories.js';

/** A real import of the rules file, not just a mention of its name. */
export const IMPORT = /@(\.\/)?AGENTS\.md/;

export const TOOLS = {
  claude: { skillsDir: '.claude/skills', entry: 'CLAUDE.md' },
  gemini: { skillsDir: '.gemini/skills', entry: 'GEMINI.md' },
  codex: { skillsDir: null, entry: null }, // Codex reads AGENTS.md directly
  antigravity: { skillsDir: '.agents/skills', entry: null }, // reads AGENTS.md; skills only from .agents/skills, never .gemini/skills
};

const MANIFEST = '.harness/manifest.json';

/** Manifest keys always use "/", so a project can move between Windows and Linux. */
export function readManifest(cwd) {
  const text = readIfExists(path.join(cwd, MANIFEST));
  const isObject = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
  let raw;
  try {
    raw = text?.trim() ? JSON.parse(stripBom(text)) : {};
    if (!isObject(raw) || !isObject(raw.files ?? {})) throw new Error('wrong shape');
  } catch {
    throw new Error(`${MANIFEST} is not valid JSON with a "files" object. Fix it or delete it, then run again.`);
  }
  const files = Object.fromEntries(Object.entries(raw.files ?? {}).map(([k, v]) => [k.replaceAll('\\', '/'), v]));
  return { ...raw, files };
}

function writeManifest(cwd, manifest) {
  refuseOutsideManifest(cwd);
  writeFile(path.join(cwd, MANIFEST), JSON.stringify(manifest, null, 2) + '\n');
}

function refuseOutsideManifest(cwd) {
  if (leavesProject(cwd, MANIFEST)) throw new Error(`${MANIFEST} points outside the project.`);
}

/**
 * Drops skills the user deleted, so update does not bring them back.
 * A tool whose whole skills folder is absent (fresh clone, ignored by git) is left to be restored.
 */
export function forgetDeleted(cwd) {
  const manifest = readManifest(cwd);
  const present = Object.values(TOOLS)
    .map((t) => t.skillsDir)
    .filter((dir) => dir && fs.existsSync(path.join(cwd, dir)));
  const gone = Object.keys(manifest.files).filter(
    (k) => present.some((dir) => k.startsWith(`${dir}/`)) && !fs.existsSync(path.join(cwd, k)),
  );
  if (!gone.length) return;
  gone.forEach((k) => delete manifest.files[k]);
  writeManifest(cwd, manifest);
}

/** The tools already set up here; all of them in a folder that has none yet. */
export function installedTools(cwd) {
  const manifest = readManifest(cwd);
  if (Array.isArray(manifest.tools)) {
    const chosen = manifest.tools.filter((t) => Object.hasOwn(TOOLS, t));
    if (chosen.length) return chosen;
  }
  // Projects set up before the choice was recorded.
  const keys = Object.keys(manifest.files);
  const withSkills = Object.keys(TOOLS).filter((t) => TOOLS[t].skillsDir);
  const listed = withSkills.filter((t) => keys.some((k) => k.startsWith(`${TOOLS[t].skillsDir}/`)));
  if (listed.length) return listed;
  const entries = withSkills.filter((t) => fs.existsSync(path.join(cwd, TOOLS[t].entry)));
  return entries.length ? entries : Object.keys(TOOLS);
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

export function installSkills({ cwd, tools, skills, force, record = false }) {
  const manifest = readManifest(cwd);
  refuseOutsideManifest(cwd);
  const report = { written: [], skipped: [], unchanged: [], outside: [] };
  for (const tool of tools) {
    const dir = TOOLS[tool].skillsDir;
    if (!dir) continue;
    for (const name of skills) {
      const src = fs.readFileSync(path.join(PKG_ROOT, 'skills', name, 'SKILL.md'), 'utf8');
      const rel = path.posix.join(dir, name, 'SKILL.md');
      const dest = path.join(cwd, rel);
      if (leavesProject(cwd, rel)) {
        report.outside.push(rel);
        continue;
      }
      const current = readIfExists(dest);
      const known = manifest.files[rel];
      const untouched = current !== null && known && (sha(current) === known || sha(toLf(current)) === known);
      if (current !== null && toLf(current) === toLf(src)) {
        manifest.files[rel] = sha(toLf(src));
        report.unchanged.push(rel);
        continue;
      }
      if (current !== null && !untouched && !force) {
        report.skipped.push(rel);
        continue;
      }
      writeFile(dest, src);
      manifest.files[rel] = sha(toLf(src));
      report.written.push(rel);
    }
  }
  // "init" records the chosen tools; adding with --tools extends a choice already recorded.
  if (record || Array.isArray(manifest.tools)) manifest.tools = [...new Set([...(manifest.tools ?? []), ...tools])];
  writeManifest(cwd, manifest);
  return report;
}

const OUTSIDE = 'points outside the project, left alone';

/** Never overwrites user text: creates what is missing and appends the import where needed. */
export function init({ cwd, tools, skills }) {
  const out = { created: [], updated: [], skipped: [], skills: null, unreadablePackage: false };
  // A broken or redirected manifest must fail before anything is written.
  readManifest(cwd);
  refuseOutsideManifest(cwd);
  const agents = path.join(cwd, 'AGENTS.md');
  if (leavesProject(cwd, 'AGENTS.md')) {
    out.skipped.push(`AGENTS.md (${OUTSIDE})`);
  } else if (readIfExists(agents) === null) {
    writeFile(agents, renderAgentsMd(cwd));
    out.created.push('AGENTS.md');
    out.unreadablePackage = Boolean(detectStack(cwd).unreadable);
  } else {
    out.skipped.push('AGENTS.md (already exists)');
  }
  for (const tool of tools) {
    const entry = TOOLS[tool].entry;
    if (!entry) continue;
    if (leavesProject(cwd, entry)) {
      out.skipped.push(`${entry} (${OUTSIDE})`);
      continue;
    }
    const file = path.join(cwd, entry);
    const text = readIfExists(file);
    if (text === null) {
      writeFile(file, `@AGENTS.md\n`);
      out.created.push(entry);
    } else if (!IMPORT.test(text) && !sameFile(file, agents)) {
      const eol = text.includes('\r\n') ? '\r\n' : '\n';
      writeFile(file, `${text.replace(/\s*$/, '')}${eol}${eol}@AGENTS.md${eol}`);
      out.updated.push(`${entry} (added @AGENTS.md)`);
    } else {
      out.skipped.push(`${entry} (already exists)`);
    }
  }
  const progress = path.join(cwd, 'PROGRESS.md');
  if (!leavesProject(cwd, 'PROGRESS.md') && readIfExists(progress) === null) {
    writeFile(progress, fs.readFileSync(path.join(PKG_ROOT, 'templates', 'PROGRESS.md'), 'utf8'));
    out.created.push('PROGRESS.md');
  }
  out.skills = installSkills({ cwd, tools, skills, record: true });
  return out;
}

export const CORE = ['plan-first', 'verify-before-done', 'rule-from-mistake', 'progress-log'];

export function resolveSkills(arg) {
  const all = listSkills();
  if (!arg) return [...CORE];
  const groups = { ...CATEGORIES, core: CORE, all };
  // A category name (e.g. "frontend") expands to all of its skills.
  const wanted = arg
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .flatMap((s) => (Object.hasOwn(groups, s) ? groups[s] : [s]));
  const bad = wanted.filter((s) => !all.includes(s));
  if (bad.length) throw new Error(`unknown skill(s): ${bad.join(', ')}. Run "harness-kit list".`);
  return [...new Set(wanted)];
}
