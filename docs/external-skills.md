# External skills

Third-party skills worth using next to harness-kit. **None of them is bundled here.** Kit skills are one file of at most 60 lines, installed with no hooks and no network calls; the ones below are larger, multi-file, or run code on their own. You install them from their authors, under their licenses.

Audited on 2026-12-14 at the commit shown. "Audited" means the files were read and searched for hooks, install scripts and telemetry. It is not a security guarantee, and upstream changes after that commit were not reviewed.

## No hooks, no telemetry

| Skill | What it does | License | Path in the repo | Commit |
|---|---|---|---|---|
| [prompt-master](https://github.com/nidhinjs/prompt-master) | Writes prompts tuned to a target AI tool | MIT | `.` (`SKILL.md`, `references/`) | `b9f82f6` |
| [unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky | Redesigns UI that looks AI-made. Optional Playwright and ffmpeg scripts | CC BY 4.0 | `skills/unslop` | `896748a` |
| [obsidian-markdown](https://github.com/obsidianmd/obsidian-skills) | Obsidian-flavored Markdown | MIT | `plugins/obsidian/skills/obsidian-markdown` | `43d0e1f` |
| [copywriting](https://github.com/coreyhaines31/marketingskills) | Landing and product page copy | MIT | `skills/copywriting` | `913b902` |
| [brag-slim](https://github.com/latent-spaces/brag) | Short launch video from a project. Needs ffmpeg and a headless browser | MIT | `skills/brag-slim` | `0637943` |
| [caveman](https://github.com/juliusbrussee/caveman) (skill only) | Terse replies, on request | Apache-2.0 | `skills/caveman` | `c5fea1e` |

For `caveman`, copy only that folder: the plugin and installer in the same repo add hooks, and the CLI sends usage stats by default.

### Install one (PowerShell)

Copy the folder; do not run the repository's installer. Set the four variables from the table.

```powershell
$repo = "https://github.com/heydamir/unslop"; $commit = "896748a"; $path = "skills/unslop"; $name = "unslop"
$tmp = Join-Path $env:TEMP "skill-$name"; git clone $repo $tmp; git -C $tmp checkout --quiet $commit
$dest = Join-Path $HOME ".claude/skills/$name"; New-Item -ItemType Directory -Force $dest | Out-Null
Copy-Item -Recurse -Force "$tmp/$path/*" $dest; Copy-Item "$tmp/LICENSE" $dest
```

For `prompt-master` the skill is the repository root: copy `SKILL.md`, `references/` and `LICENSE`.

## Adds hooks or telemetry: read before installing

| Project | License | What it runs by itself |
|---|---|---|
| [taste-skill](https://github.com/leonxlnx/taste-skill) | MIT | A `Stop` hook declared in the skill (up to 10 minutes, runs a headless browser check). About 39 MB |
| [impeccable](https://github.com/pbakaus/impeccable) | Apache-2.0 | Plugin hooks `SessionStart`, `PostToolUse`, `Stop`; daily update check; asks once about telemetry (`DO_NOT_TRACK=1`, `IMPECCABLE_OFFLINE=1`) |
| [planning-with-files](https://github.com/OthmanAdi/planning-with-files) | MIT | Hooks in the skill itself: `UserPromptSubmit`, `PreToolUse`, `PostToolUse`, `PreCompact`, `Stop` |
| [claude-mem](https://github.com/thedotmack/claude-mem) | Apache-2.0 | Hooks on almost every event; anonymous analytics on by default (`npx claude-mem telemetry disable`) |
| [Understand-Anything](https://github.com/Egonex-AI/Understand-Anything) | MIT | `SessionStart` and `PostToolUse` hooks that keep its code graph fresh |
| [gstack](https://github.com/garrytan/gstack) | MIT | `SessionStart` hook, update check on by default, optional second-model reviews that send code to Codex or Claude Code under your login; telemetry is opt-in |
| [claude-octopus](https://github.com/nyldn/claude-octopus) | MIT | Hooks on about ten events, multi-provider orchestration; its webhook telemetry is off by default |

## Already covered elsewhere

- `skill-creator` ships in [anthropics/skills](https://github.com/anthropics/skills).
- `i-have-adhd` is listed under Recommended companions in the README.
