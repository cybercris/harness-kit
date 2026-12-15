import path from 'node:path';
import fs from 'node:fs';
import { readIfExists, parseFrontmatter } from './fsutil.js';
import { githubRepo, hasNoRuleset } from './protect.js';
import { checkProfile } from './profiles.js';

/** Placeholders written by init; a plain "TODO" in a legitimate rule does not count. */
export const TODO_MARKER = /TODO: (describe the stack|command that runs)/;

/** A secret-like assignment, unless the whole value only points somewhere else (env var, <placeholder>). */
const SECRET =
  /\b(password|secret|api[_-]?key)\s*[:=]\s*(?!["'`]?(?:(?:process\.env|import\.meta\.env|os\.environ)[\w.\[\]"']*|\$\{\w+\}|<[^>\n]*>)["'`;,.)]*[ \t]*\r?$)\S{8,}/im;

/** Returns { problems: string[], warnings: string[] }. Exit code 1 only on problems. */
export function check(cwd, { gh } = {}) {
  const problems = [];
  const warnings = [];
  const agents = readIfExists(path.join(cwd, 'AGENTS.md'));

  if (agents === null) {
    problems.push('AGENTS.md not found. Run: npx @cybercris/harness-kit init');
  } else {
    const lines = agents.split('\n').length;
    if (lines > 200) problems.push(`AGENTS.md has ${lines} lines. Agents follow short files better: keep it under 200 (ideal: under 100).`);
    else if (lines > 120) warnings.push(`AGENTS.md has ${lines} lines. Consider moving details into skills.`);
    if (TODO_MARKER.test(agents)) problems.push('AGENTS.md still has TODO placeholders from the template. Fill them in.');
    if (!/##\s*(Definition of done|Done)/i.test(agents)) problems.push('AGENTS.md has no "Definition of done" section.');
    if (!/##\s*Rules/i.test(agents)) warnings.push('AGENTS.md has no "Rules" section (where each repeated mistake becomes a line).');
    for (const [label, name] of [['Test', 'test'], ['Lint', 'lint']]) {
      if (new RegExp(`^- ${label}:\\s*\`\\(none\\)\``, 'm').test(agents)) {
        warnings.push(`AGENTS.md has no ${name} command. The agent cannot verify that part of its work.`);
      }
    }
    if (SECRET.test(agents)) problems.push('AGENTS.md looks like it contains a secret. Remove it.');
  }

  for (const entry of ['CLAUDE.md', 'GEMINI.md']) {
    const text = readIfExists(path.join(cwd, entry));
    if (text !== null && !text.includes('AGENTS.md')) {
      warnings.push(`${entry} does not point to AGENTS.md. Two rule files drift apart: import it with "@AGENTS.md".`);
    }
  }

  for (const dir of ['.claude/skills', '.gemini/skills']) {
    const root = path.join(cwd, dir);
    if (!fs.existsSync(root)) continue;
    for (const d of fs.readdirSync(root, { withFileTypes: true })) {
      if (!d.isDirectory()) continue;
      const file = path.join(root, d.name, 'SKILL.md');
      const text = readIfExists(file);
      const rel = path.join(dir, d.name, 'SKILL.md');
      if (text === null) {
        problems.push(`${rel}: missing SKILL.md`);
        continue;
      }
      const fm = parseFrontmatter(text);
      if (!fm || !fm.name || !fm.description) problems.push(`${rel}: frontmatter needs "name" and "description"`);
      else {
        if (fm.name !== d.name) problems.push(`${rel}: name "${fm.name}" must match the folder "${d.name}"`);
        if (fm.description.length < 40) warnings.push(`${rel}: description is too short for the agent to know when to use it`);
      }
    }
  }

  if (readIfExists(path.join(cwd, 'PROGRESS.md')) === null) warnings.push('PROGRESS.md not found: the next session starts with no memory of this one.');
  warnings.push(...checkProfile(cwd));
  const repo = githubRepo(cwd);
  if (repo && hasNoRuleset(repo, gh)) {
    warnings.push(`${repo} has no active branch ruleset, so main is not protected. Run: npx @cybercris/harness-kit protect`);
  }
  return { problems, warnings };
}
