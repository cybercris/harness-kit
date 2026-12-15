import path from 'node:path';
import fs from 'node:fs';
import readline from 'node:readline/promises';
import { PKG_ROOT, listSkills, listPrompts, parseFrontmatter } from './fsutil.js';
import { init, installSkills, installedSkills, resolveSkills, TOOLS } from './init.js';
import { check, TODO_MARKER } from './check.js';
import { CATEGORIES, categoryOf } from './categories.js';
import { protect, parseChecks, githubRepo } from './protect.js';
import { planProfile, applyProfile, PROFILES } from './profiles.js';

const HELP = `harness-kit: rules, skills and prompts for AI coding agents

Usage
  npx @cybercris/harness-kit init [--tools claude,gemini,codex] [--skills core|all|a,b]
  npx @cybercris/harness-kit init --profile base|node-ts|web-app|llm-app [--coverage 75]
                                                     also write CI, CodeQL, Dependabot and quality gates
  npx @cybercris/harness-kit add <skill|category...> install more skills (e.g. add frontend security)
  npx @cybercris/harness-kit update [--force]        refresh installed skills (skips files you edited)
  npx @cybercris/harness-kit list                    show skills and prompts
  npx @cybercris/harness-kit prompt <name>           print a prompt, ready to paste
  npx @cybercris/harness-kit check                   validate AGENTS.md and skills (exit 1 on problems)
  npx @cybercris/harness-kit protect [owner/repo]    protect the default branch with a solo-dev ruleset (needs gh)

Options
  --tools   claude,gemini,codex (default: claude,gemini,codex)
  --skills  core (default), all, or a comma list
  --profile (init) ${PROFILES.join(', ')}: each includes the one before
  --coverage (init, node profiles) add a line coverage gate with this minimum, off by default
  --force   (add, update) overwrite skill files you edited
  --checks  (protect) comma list of CI job names that must pass before a merge
  --dry-run (protect) print the ruleset and change nothing
`;

function parseArgs(argv) {
  const opts = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--force') opts.force = true;
    else if (a === '--dry-run') opts.dryRun = true;
    else if (['--tools', '--skills', '--checks', '--profile', '--coverage'].includes(a)) {
      const value = argv[++i];
      if (!value || value.startsWith('--')) throw new Error(`${a} needs a value. See "harness-kit --help".`);
      opts[a.slice(2)] = value;
    }
    else if (a === '-h' || a === '--help') opts.help = true;
    else if (a.startsWith('--')) throw new Error(`unknown option ${a}`);
    else opts._.push(a);
  }
  return opts;
}

function requireSkillsFolder(tools) {
  if (tools.every((t) => !TOOLS[t].skillsDir)) {
    throw new Error(`${tools.join(', ')} reads AGENTS.md directly and has no skills folder. Nothing to install.`);
  }
}

function parseTools(arg) {
  const tools = (arg || 'claude,gemini,codex').split(',').map((s) => s.trim()).filter(Boolean);
  const bad = tools.filter((t) => !TOOLS[t]);
  if (bad.length) throw new Error(`unknown tool(s): ${bad.join(', ')}. Use: ${Object.keys(TOOLS).join(', ')}`);
  return tools;
}

/** Null when there is nobody to answer (CI, pipes). */
function terminalAsk() {
  if (!process.stdin.isTTY || !process.stdout.isTTY) return null;
  return async (question) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    try {
      return await rl.question(question);
    } finally {
      rl.close();
    }
  };
}

/** Changing repo settings is visible to others, so the default answer is no. */
async function offerProtect(cwd, { gh, ask = terminalAsk() }) {
  const repo = githubRepo(cwd);
  if (!repo) return;
  const answer = ask ? await ask(`\nProtect the default branch of ${repo} now (no force push or deletion for anyone, PR rule that admins bypass)? [y/N] `) : '';
  if (!/^y(es)?$/i.test(answer.trim())) {
    console.log(`\nTo protect main later: npx @cybercris/harness-kit protect ${repo}`);
    return;
  }
  try {
    console.log(protect({ repo, gh }));
  } catch (err) {
    console.log(`Could not protect ${repo}: ${err.message}`);
  }
}

export async function run(argv, cwd = process.cwd(), deps = {}) {
  const opts = parseArgs(argv);
  const [cmd, ...rest] = opts._;
  if (opts.help || !cmd) {
    console.log(HELP);
    return;
  }

  if (cmd !== 'protect' && (opts.dryRun || opts.checks !== undefined)) {
    throw new Error('--checks and --dry-run work only with "protect".');
  }

  if (cmd !== 'init' && (opts.profile !== undefined || opts.coverage !== undefined)) {
    throw new Error('--profile and --coverage work only with "init".');
  }

  if (cmd === 'init') {
    if (opts.force) {
      throw new Error('init never overwrites your files. To regenerate one, delete it, then run init. For skills, use "update --force".');
    }
    if (opts.coverage !== undefined && !opts.profile) throw new Error('--coverage needs --profile node-ts, web-app or llm-app.');
    // Planned before anything is written, so a bad profile option leaves the folder untouched.
    const plan = opts.profile && planProfile(cwd, { profile: opts.profile, coverage: opts.coverage === undefined ? undefined : Number(opts.coverage) });
    const res = init({ cwd, tools: parseTools(opts.tools), skills: resolveSkills(opts.skills) });
    res.created.forEach((f) => console.log(`  created  ${f}`));
    res.updated.forEach((f) => console.log(`  updated  ${f}`));
    res.skills.written.forEach((f) => console.log(`  skill    ${f}`));
    [...res.skipped, ...res.skills.skipped.map((f) => `${f} (edited by you, kept)`)].forEach((f) => console.log(`  kept     ${f}`));
    const profile = plan && applyProfile(cwd, plan);
    if (profile) {
      profile.created.forEach((f) => console.log(`  created  ${f}`));
      profile.updated.forEach((f) => console.log(`  updated  ${f}`));
      profile.kept.forEach((f) => console.log(`  kept     ${f}`));
      profile.notes.forEach((n) => console.log(`  note     ${n}`));
    }
    const agentsText = fs.readFileSync(path.join(cwd, 'AGENTS.md'), 'utf8');
    if (TODO_MARKER.test(agentsText)) console.log('\nAGENTS.md has TODO lines (stack or commands not detected). Fill them in before running check.');
    await offerProtect(cwd, deps);
    if (profile?.required.length) {
      console.log(`\nAfter these jobs have run once on GitHub, require them (stable names):\n  npx @cybercris/harness-kit protect --checks "${profile.required.join(',')}"`);
    }
    console.log('\nNext: open AGENTS.md, fix anything the detection got wrong, then run "npx @cybercris/harness-kit check".');
    return;
  }

  if (cmd === 'protect') {
    const repo = rest[0] ?? githubRepo(cwd);
    console.log(protect({ repo, checks: parseChecks(opts.checks), dryRun: opts.dryRun, gh: deps.gh }));
    return;
  }

  if (cmd === 'add') {
    if (!rest.length) throw new Error('usage: harness-kit add <skill...>');
    const skills = resolveSkills(rest.join(','));
    const tools = parseTools(opts.tools);
    requireSkillsFolder(tools);
    const res = installSkills({ cwd, tools, skills, force: opts.force });
    res.written.forEach((f) => console.log(`  skill    ${f}`));
    res.skipped.forEach((f) => console.log(`  kept     ${f} (edited by you, use --force)`));
    return;
  }

  if (cmd === 'update') {
    const manifest = path.join(cwd, '.harness', 'manifest.json');
    if (!fs.existsSync(manifest)) throw new Error('no .harness/manifest.json here. Run "harness-kit init" first.');
    const tools = parseTools(opts.tools);
    requireSkillsFolder(tools);
    for (const tool of tools) {
      const skills = installedSkills(cwd, tool);
      if (!skills.length) continue;
      const res = installSkills({ cwd, tools: [tool], skills, force: opts.force });
      res.written.forEach((f) => console.log(`  updated  ${f}`));
      res.skipped.forEach((f) => console.log(`  kept     ${f} (edited by you, use --force)`));
    }
    return;
  }

  if (cmd === 'list') {
    console.log('Skills (npx @cybercris/harness-kit add <name> or add <category>)');
    const uncategorized = listSkills().filter((s) => !categoryOf(s));
    const groups = { ...CATEGORIES, ...(uncategorized.length ? { other: uncategorized } : {}) };
    for (const [category, names] of Object.entries(groups)) {
      console.log(`\n  ${category}`);
      for (const name of names) {
        const fm = parseFrontmatter(fs.readFileSync(path.join(PKG_ROOT, 'skills', name, 'SKILL.md'), 'utf8'));
        console.log(`    ${name.padEnd(26)} ${fm?.description ?? ''}`);
      }
    }
    console.log('\nPrompts (npx @cybercris/harness-kit prompt <name>)');
    for (const name of listPrompts()) console.log(`  ${name}`);
    return;
  }

  if (cmd === 'prompt') {
    const name = rest[0];
    if (!name || !listPrompts().includes(name)) throw new Error(`usage: harness-kit prompt <name>. Available: ${listPrompts().join(', ')}`);
    process.stdout.write(fs.readFileSync(path.join(PKG_ROOT, 'prompts', `${name}.md`), 'utf8'));
    return;
  }

  if (cmd === 'check') {
    const { problems, warnings } = check(cwd, deps);
    warnings.forEach((w) => console.log(`  warn     ${w}`));
    problems.forEach((p) => console.log(`  problem  ${p}`));
    if (!problems.length) console.log(warnings.length ? '\nOK, with warnings.' : 'OK. Harness looks healthy.');
    if (problems.length) process.exitCode = 1;
    return;
  }

  throw new Error(`unknown command "${cmd}". Run "harness-kit --help".`);
}
