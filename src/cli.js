import path from 'node:path';
import fs from 'node:fs';
import { PKG_ROOT, listSkills, listPrompts, parseFrontmatter } from './fsutil.js';
import { init, installSkills, resolveSkills, TOOLS } from './init.js';
import { check, TODO_MARKER } from './check.js';
import { CATEGORIES, categoryOf } from './categories.js';

const HELP = `harness-kit: rules, skills and prompts for AI coding agents

Usage
  npx @cybercris/harness-kit init [--tools claude,gemini,codex] [--skills core|all|a,b] [--force]
  npx @cybercris/harness-kit add <skill|category...> install more skills (e.g. add frontend security)
  npx @cybercris/harness-kit update [--force]        refresh installed skills (skips files you edited)
  npx @cybercris/harness-kit list                    show skills and prompts
  npx @cybercris/harness-kit prompt <name>           print a prompt, ready to paste
  npx @cybercris/harness-kit check                   validate AGENTS.md and skills (exit 1 on problems)

Options
  --tools   claude,gemini,codex (default: claude,gemini,codex)
  --skills  core (default), all, or a comma list
  --force   overwrite files that already exist
`;

function parseArgs(argv) {
  const opts = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--force') opts.force = true;
    else if (a === '--tools' || a === '--skills') {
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

function parseTools(arg) {
  const tools = (arg || 'claude,gemini,codex').split(',').map((s) => s.trim()).filter(Boolean);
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

  if (cmd === 'init') {
    const res = init({ cwd, tools: parseTools(opts.tools), skills: resolveSkills(opts.skills), force: opts.force });
    res.created.forEach((f) => console.log(`  created  ${f}`));
    res.skills.written.forEach((f) => console.log(`  skill    ${f}`));
    [...res.skipped, ...res.skills.skipped.map((f) => `${f} (edited by you, kept)`)].forEach((f) => console.log(`  kept     ${f}`));
    const agentsText = fs.readFileSync(path.join(cwd, 'AGENTS.md'), 'utf8');
    if (TODO_MARKER.test(agentsText)) console.log('\nAGENTS.md has TODO lines (stack or commands not detected). Fill them in before running check.');
    console.log('\nNext: open AGENTS.md, fix anything the detection got wrong, then run "npx @cybercris/harness-kit check".');
    return;
  }

  if (cmd === 'add') {
    if (!rest.length) throw new Error('usage: harness-kit add <skill...>');
    const skills = resolveSkills(rest.join(','));
    const res = installSkills({ cwd, tools: parseTools(opts.tools), skills, force: opts.force });
    res.written.forEach((f) => console.log(`  skill    ${f}`));
    res.skipped.forEach((f) => console.log(`  kept     ${f} (edited by you, use --force)`));
    return;
  }

  if (cmd === 'update') {
    const manifest = path.join(cwd, '.harness', 'manifest.json');
    if (!fs.existsSync(manifest)) throw new Error('no .harness/manifest.json here. Run "harness-kit init" first.');
    const known = Object.keys(JSON.parse(fs.readFileSync(manifest, 'utf8')).files);
    const names = [...new Set(known.map((f) => f.split(path.sep).slice(-2)[0]))].filter((n) => listSkills().includes(n));
    const res = installSkills({ cwd, tools: parseTools(opts.tools), skills: names, force: opts.force });
    res.written.forEach((f) => console.log(`  updated  ${f}`));
    res.skipped.forEach((f) => console.log(`  kept     ${f} (edited by you, use --force)`));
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
    warnings.forEach((w) => console.log(`  warn     ${w}`));
    problems.forEach((p) => console.log(`  problem  ${p}`));
    if (!problems.length) console.log(warnings.length ? '\nOK, with warnings.' : 'OK. Harness looks healthy.');
    if (problems.length) process.exitCode = 1;
    return;
  }

  throw new Error(`unknown command "${cmd}". Run "harness-kit --help".`);
}
