import path from 'node:path';
import fs from 'node:fs';
import { PKG_ROOT, listSkills, listPrompts, parseFrontmatter, readIfExists } from './fsutil.js';
import { init, installSkills, installedSkills, installedTools, forgetDeleted, resolveSkills, TOOLS } from './init.js';
import { check, TODO_MARKER } from './check.js';
import { verifyCommands } from './verify.js';
import { CATEGORIES, categoryOf } from './categories.js';

const HELP = `harness-kit: rules, skills and prompts for AI coding agents

Usage
  npx @cybercris/harness-kit init [--tools claude,gemini,antigravity,codex] [--skills core|all|a,b]
  npx @cybercris/harness-kit add <skill|category...> install more skills (e.g. add frontend security)
  npx @cybercris/harness-kit update [--force]        refresh installed skills (skips files you edited)
  npx @cybercris/harness-kit list                    show skills and prompts
  npx @cybercris/harness-kit prompt <name>           print a prompt, ready to paste
  npx @cybercris/harness-kit check [--run]           validate AGENTS.md and skills (exit 1 on problems)

Options
  --tools   claude,gemini,antigravity,codex (default: all four)
  --skills  core (default), all, or a comma list
  --force   (add, update) overwrite skill files you edited
  --run     (check) also run the Test, Lint and Typecheck commands of AGENTS.md and report what happens
`;

function parseArgs(argv) {
  const opts = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const [a, inline] = argv[i].startsWith('--') ? argv[i].split(/=(.*)/s) : [argv[i]];
    if (a === '--force' && inline === undefined) opts.force = true;
    else if (a === '--run' && inline === undefined) opts.run = true;
    else if (a === '--tools' || a === '--skills') {
      const value = inline ?? argv[++i];
      if (!value || value.startsWith('--') || !value.split(',').some((v) => v.trim())) {
        throw new Error(`${a} needs a value. See "harness-kit --help".`);
      }
      opts[a.slice(2)] = value;
    } else if (a === '-h' || a === '--help') opts.help = true;
    else if (a.startsWith('-') && a.length > 1) throw new Error(`unknown option ${argv[i]}`);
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
  const tools = (arg || 'claude,gemini,antigravity,codex').split(',').map((s) => s.trim()).filter(Boolean);
  const bad = tools.filter((t) => !TOOLS[t]);
  if (bad.length) throw new Error(`unknown tool(s): ${bad.join(', ')}. Use: ${Object.keys(TOOLS).join(', ')}`);
  return tools;
}

export async function run(argv, cwd = process.cwd()) {
  const opts = parseArgs(argv);
  const [cmd, ...rest] = opts._;
  if (opts.help || !cmd) {
    console.log(HELP);
    return;
  }
  if (opts.run && cmd !== 'check') throw new Error('--run is only for "check". See "harness-kit --help".');

  const extra = { init: 0, update: 0, list: 0, check: 0, prompt: 1 }[cmd];
  // "." is this folder, which is where every command works anyway.
  const args = extra === 0 ? rest.filter((a) => a !== '.') : rest;
  if (args.length > extra) throw new Error(`unexpected argument "${args[extra]}". See "harness-kit --help".`);

  if (cmd === 'init') {
    if (opts.force) {
      throw new Error('init never overwrites your files. To regenerate one, delete it, then run init. For skills, use "update --force".');
    }
    const tools = parseTools(opts.tools);
    const res = init({ cwd, tools, skills: resolveSkills(opts.skills) });
    res.created.forEach((f) => console.log(`  created  ${f}`));
    res.updated.forEach((f) => console.log(`  updated  ${f}`));
    res.skills.written.forEach((f) => console.log(`  skill    ${f}`));
    [
      ...res.skipped,
      ...res.skills.skipped.map((f) => `${f} (edited by you, kept)`),
      ...res.skills.outside.map((f) => `${f} (points outside the project, left alone)`),
    ].forEach((f) => console.log(`  kept     ${f}`));
    if (tools.every((t) => !TOOLS[t].skillsDir)) console.log('\nNo skills installed: codex reads AGENTS.md directly and has no skills folder.');
    if (res.unreadablePackage) console.log('\npackage.json could not be read (not a valid JSON object). Fill in the commands in AGENTS.md.');
    const agentsText = readIfExists(path.join(cwd, 'AGENTS.md')) ?? '';
    if (TODO_MARKER.test(agentsText)) console.log('\nAGENTS.md has TODO lines (stack or commands not detected). Fill them in before running check.');
    console.log('\nNext: open AGENTS.md, fix anything the detection got wrong, then run "npx @cybercris/harness-kit check".');
    return;
  }

  if (cmd === 'add') {
    if (!rest.length) throw new Error('usage: harness-kit add <skill...>');
    const skills = resolveSkills(rest.join(','));
    const tools = opts.tools ? parseTools(opts.tools) : installedTools(cwd);
    requireSkillsFolder(tools);
    const res = installSkills({ cwd, tools, skills, force: opts.force });
    res.written.forEach((f) => console.log(`  skill    ${f}`));
    res.outside.forEach((f) => console.log(`  kept     ${f} (points outside the project, left alone)`));
    res.skipped.forEach((f) => console.log(`  kept     ${f} (edited by you, use --force)`));
    return;
  }

  if (cmd === 'update') {
    const manifest = path.join(cwd, '.harness', 'manifest.json');
    if (!fs.existsSync(manifest)) throw new Error('no .harness/manifest.json here. Run "harness-kit init" first.');
    const tools = parseTools(opts.tools);
    requireSkillsFolder(tools);
    forgetDeleted(cwd);
    for (const tool of tools) {
      const skills = installedSkills(cwd, tool);
      if (!skills.length) continue;
      const res = installSkills({ cwd, tools: [tool], skills, force: opts.force });
      res.written.forEach((f) => console.log(`  updated  ${f}`));
      res.outside.forEach((f) => console.log(`  kept     ${f} (points outside the project, left alone)`));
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
    const { problems, warnings } = check(cwd);
    if (opts.run) {
      const verified = verifyCommands(cwd);
      verified.ran.forEach((r) => console.log(`  ran      ${r.label}: ${r.command} (${r.seconds}s)`));
      problems.push(...verified.problems);
      warnings.push(...verified.warnings);
    }
    warnings.forEach((w) => console.log(`  warn     ${w}`));
    problems.forEach((p) => console.log(`  problem  ${p}`));
    if (!problems.length) console.log(warnings.length ? '\nOK, with warnings.' : 'OK. Harness looks healthy.');
    if (problems.length) process.exitCode = 1;
    return;
  }

  throw new Error(`unknown command "${cmd}". Run "harness-kit --help".`);
}
