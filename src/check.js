import path from 'node:path';
import fs from 'node:fs';
import { readIfExists, parseFrontmatter, sameFile } from './fsutil.js';
import { IMPORT } from './init.js';

/** Placeholders written by init; a plain "TODO" in a legitimate rule does not count. */
export const TODO_MARKER = /TODO: (describe the stack|command that runs)/;

/** The plain names are strict: any value of 8+ characters counts, also on the next line. */
const PLAIN = /\b(?:password|secret|api[_-]?key)\s*[:=]\s*/gi;
/** Longer names (DB_PASSWORD, "api_key", GH_TOKEN) are common in prose and code, so the value must look like a key. */
const NAMED = /[\w-]*(?:password|secret|api[_-]?key|token)["'`]?[ \t]*[:=][ \t]*/gi;
/** A whole value that only points somewhere else: env var, CI expression, placeholder or mask. */
const REFERENCE = /^["'`]?(?:(?:process\.env|import\.meta\.env|os\.environ)(?:\??\.\w+|\[[^\]\n]*\])*|os\.getenv\([^)\n]*\)|ENV\[[^\]\n]*\]|\$\{\{[^}\n]*\}\}|\$\{\w+\}|\$[A-Z_][A-Z0-9_]*|<[^>\n]*>|\*{3,}|[xX]{6,}|[Yy][Oo][Uu][Rr][_-][A-Za-z_-]+|\.{3})(?=["'`;,.)]*(?:\s|$))/;
/** A literal used when the reference is empty, as in: env.KEY || "literal". */
const FALLBACK = /(?:\|\||\?\?|\?.*:|\bor\b|\belse\b|,|\+)[ \t]*["'`](?!<|\*{3})[^"'`\n]{8,}["'`]/;
const CODE_OR_PATH = /[()[\]{}]|^\.{0,2}\/|^(?!eyJ)[A-Za-z_]\w*(?:\??\.\w+)+$|\.(?:[cm]?[tj]sx?|py|go|rs|md|json|ya?ml)$/;

const looksLikeKey = (value) =>
  value.length >= 8 && /[A-Za-z]/.test(value) && (value.match(/\d/g)?.length ?? 0) >= 2 && !CODE_OR_PATH.test(value);

/** True when some assignment matched by "name" holds a literal rather than a reference. */
function assigns(text, name, isSecret) {
  return [...text.matchAll(name)].some((m) => {
    const rest = text.slice(m.index + m[0].length).split(/\r?\n/, 1)[0];
    return REFERENCE.test(rest) ? FALLBACK.test(rest) : isSecret(rest);
  });
}

const hasSecret = (text) =>
  assigns(text, PLAIN, (rest) => /^\S{8}/.test(rest)) ||
  assigns(text, NAMED, (rest) => looksLikeKey(/^["'`]?([^\s"'`,;]*)/.exec(rest)[1]));

/** A few tool-specific lines are normal; this many means shared rules are hiding in a file only one tool reads. */
const OWN_LINES_WARN = 5;

/** Lines of real text: no blanks, no headings, not the import itself. */
const ownLines = (text) =>
  text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !/^#{1,6}(\s|$)/.test(l) && !IMPORT.test(l)).length;

/** stat follows links; null for a missing path or a broken link. */
function statOrNull(file) {
  try {
    return fs.statSync(file);
  } catch {
    return null;
  }
}

function checkSkills(cwd, dir, problems, warnings) {
  const root = path.join(cwd, dir);
  if (!statOrNull(root)?.isDirectory()) return;
  for (const name of fs.readdirSync(root)) {
    const folder = statOrNull(path.join(root, name));
    if (folder && !folder.isDirectory()) continue;
    const text = readIfExists(path.join(root, name, 'SKILL.md'));
    const rel = path.join(dir, name, 'SKILL.md');
    if (text === null) {
      problems.push(`${rel}: missing SKILL.md`);
      continue;
    }
    const fm = parseFrontmatter(text);
    if (!fm || !fm.name || !fm.description) problems.push(`${rel}: frontmatter needs "name" and "description"`);
    else {
      if (fm.name !== name) problems.push(`${rel}: name "${fm.name}" must match the folder "${name}"`);
      if (fm.description.length < 40) warnings.push(`${rel}: description is too short for the agent to know when to use it`);
    }
  }
}

/** Returns { problems: string[], warnings: string[] }. Exit code 1 only on problems. */
export function check(cwd) {
  const problems = [];
  const warnings = [];
  const agents = readIfExists(path.join(cwd, 'AGENTS.md'));

  if (agents === null) {
    problems.push('AGENTS.md not found. Run: npx @cybercris/harness-kit init');
  } else {
    const lines = agents.replace(/\r?\n$/, '').split('\n').length;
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
    if (hasSecret(agents)) problems.push('AGENTS.md looks like it contains a secret. Remove it.');
  }

  for (const entry of ['CLAUDE.md', 'GEMINI.md']) {
    const file = path.join(cwd, entry);
    const text = readIfExists(file);
    if (text === null || sameFile(file, path.join(cwd, 'AGENTS.md'))) continue;
    if (!IMPORT.test(text)) {
      warnings.push(`${entry} does not point to AGENTS.md. Two rule files drift apart: import it with "@AGENTS.md".`);
    } else if (ownLines(text) >= OWN_LINES_WARN) {
      warnings.push(
        `${entry} has ${ownLines(text)} lines of its own next to the import. Codex, Cursor, Antigravity and other tools read only AGENTS.md and never see them. Move the shared rules into AGENTS.md and keep here only what is specific to this tool.`,
      );
    }
  }

  for (const dir of ['.claude/skills', '.gemini/skills', '.agents/skills']) checkSkills(cwd, dir, problems, warnings);

  if (readIfExists(path.join(cwd, 'PROGRESS.md')) === null) warnings.push('PROGRESS.md not found: the next session starts with no memory of this one.');
  return { problems, warnings };
}
