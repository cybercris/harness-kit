import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const PKG_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const sha = (text) => crypto.createHash('sha256').update(text).digest('hex').slice(0, 16);

/** Line endings change with git checkouts; they are not edits. */
export const toLf = (text) => text.replace(/\r\n/g, '\n');

export const stripBom = (text) => text.replace(/^\uFEFF/, '');

/** True when both paths exist and are the same file on disk (symlink or hard link). */
export function sameFile(a, b) {
  try {
    const x = fs.statSync(a);
    const y = fs.statSync(b);
    return x.ino !== 0 && x.ino === y.ino && x.dev === y.dev;
  } catch {
    return false;
  }
}

/** True when the links on the way to "rel" lead out of the project, so writing there would too. */
export function leavesProject(cwd, rel) {
  const root = fs.realpathSync(cwd);
  let current = root;
  const parts = rel.split('/');
  let hops = 0;
  while (parts.length) {
    const part = parts.shift();
    if (!part || part === '.') continue;
    const next = part === '..' ? path.dirname(current) : path.join(current, part);
    let link = false;
    try {
      link = fs.lstatSync(next).isSymbolicLink();
    } catch {
      // Not there yet: it would be created at this spot.
    }
    if (!link) {
      current = next;
      continue;
    }
    if (++hops > 40) return true;
    try {
      current = fs.realpathSync(next);
    } catch {
      // Broken link: follow it one part at a time, the next part may be a link too.
      const target = fs.readlinkSync(next).replace(/^\\\\\?\\/, '');
      const { root: top } = path.parse(target);
      if (path.isAbsolute(target)) current = top;
      parts.unshift(...target.slice(path.isAbsolute(target) ? top.length : 0).split(/[\\/]/));
    }
  }
  const inside = path.relative(root, current);
  return inside === '..' || inside.startsWith(`..${path.sep}`) || path.isAbsolute(inside);
}

export function readIfExists(file) {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch {
    return null;
  }
}

export function writeFile(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

export function listSkills() {
  const dir = path.join(PKG_ROOT, 'skills');
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();
}

export function listPrompts() {
  const dir = path.join(PKG_ROOT, 'prompts');
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .map((f) => f.replace(/\.md$/, ''))
    .sort();
}

/** Parses the tiny YAML frontmatter used by SKILL.md: plain, quoted and block values. */
export function parseFrontmatter(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(stripBom(text));
  if (!m) return null;
  const out = {};
  const lines = m[1].split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const kv = /^([A-Za-z_-]+):\s*(.*)$/.exec(lines[i]);
    if (!kv) continue;
    let value = kv[2].trim();
    // "key: >" or "key: |" and plain values continued on indented lines.
    const block = /^[>|][+-]?$/.test(value);
    if (block) value = '';
    while (i + 1 < lines.length && /^\s+\S/.test(lines[i + 1])) value = `${value} ${lines[++i].trim()}`.trim();
    out[kv[1]] = value.replace(/^(["'])(.*)\1$/, '$2');
  }
  return out;
}
