import path from 'node:path';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { readIfExists } from './fsutil.js';

/** The commands of AGENTS.md that prove the code works. Build can be slow and is left out. */
const LABELS = ['Test', 'Lint', 'Typecheck'];

/** A plain word: no quotes, no variables, no operators. Anything else needs a shell, which is never used. */
const PLAIN_WORD = /^[\w@%+=:,./-]+$/;

/** Programs that are .cmd files on Windows: Node refuses to start them without a shell. */
const CMD_SHIMS = new Set(['pnpm', 'yarn', 'mvn', 'gradle']);

/**
 * Turns a split command into something spawnSync can start without a shell.
 * On Windows npm and npx are .cmd files, so they run through node and their own cli script.
 */
export function resolveCommand(argv, platform = process.platform, exists = fs.existsSync) {
  const [name, ...rest] = argv;
  if (platform !== 'win32') return { file: name, args: rest };
  const base = name.toLowerCase().replace(/\.cmd$/, '');
  if (base === 'npm' || base === 'npx') {
    const cli = path.join(path.dirname(process.execPath), 'node_modules', 'npm', 'bin', `${base}-cli.js`);
    if (exists(cli)) return { file: process.execPath, args: [cli, ...rest] };
    return { unsupported: `${base} cannot be started without a shell on this system. Run it yourself.` };
  }
  if (CMD_SHIMS.has(base)) {
    return { unsupported: `${base} is a .cmd file, which cannot be started without a shell on Windows. Run it yourself.` };
  }
  return { file: name, args: rest };
}

/** The command written after "- Label:" in AGENTS.md, or null when there is none worth running. */
function commandFor(agents, label) {
  const m = new RegExp(`^- ${label}:\\s*\`([^\`]*)\`\\s*$`, 'm').exec(agents);
  const command = m?.[1].trim();
  if (!command || command === '(none)' || command.startsWith('TODO')) return null;
  return command;
}

/**
 * Runs the Test, Lint and Typecheck commands of AGENTS.md, one by one, the way you would run them yourself.
 * Only plain commands run, never through a shell. Returns { problems, warnings, ran }.
 * A command that cannot start is a problem; one that fails or hangs is a warning (the suite may be red on purpose).
 */
export function verifyCommands(cwd, { timeoutMs = 120_000 } = {}) {
  const out = { problems: [], warnings: [], ran: [] };
  const agents = readIfExists(path.join(cwd, 'AGENTS.md'));
  if (agents === null) return out;
  for (const label of LABELS) {
    const command = commandFor(agents, label);
    if (!command) continue;
    const words = command.split(/\s+/);
    if (!words.every((w) => PLAIN_WORD.test(w))) {
      out.warnings.push(`${label} command not run: "${command}" uses shell syntax, and harness-kit runs only plain commands. Run it yourself.`);
      continue;
    }
    const target = resolveCommand(words);
    if (target.unsupported) {
      out.warnings.push(`${label} command not run: ${target.unsupported}`);
      continue;
    }
    const started = Date.now();
    const r = spawnSync(target.file, target.args, {
      cwd,
      encoding: 'utf8',
      timeout: timeoutMs,
      shell: false,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
      maxBuffer: 16 * 1024 * 1024,
    });
    const seconds = Math.round((Date.now() - started) / 100) / 10;
    if (r.error?.code === 'ENOENT') {
      out.problems.push(`${label} command "${command}" cannot start: ${words[0]} not found. AGENTS.md lists a command that does not exist here.`);
    } else if (r.error?.code === 'ETIMEDOUT') {
      out.warnings.push(`${label} command "${command}" did not finish in ${Math.round(timeoutMs / 1000)}s and was stopped. An agent waiting on it would stall.`);
    } else if (r.error?.code === 'EINVAL') {
      out.warnings.push(`${label} command not run: ${words[0]} cannot be started without a shell on this system. Run it yourself.`);
    } else if (r.error) {
      out.warnings.push(`${label} command "${command}" could not run: ${r.error.message}`);
    } else if (r.status !== 0) {
      out.warnings.push(`${label} command "${command}" failed: exit code ${r.status}. The suite is red, so an agent could not tell its own breakage from this one.`);
    } else {
      out.ran.push({ label, command, ok: true, seconds });
    }
  }
  return out;
}
