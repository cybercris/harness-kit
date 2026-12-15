---
name: protect-main
description: Use when a GitHub repo is new or published, shows "Your main branch isn't protected", or the user asks to protect main or add branch rulesets.
---

# Protect main

Two solo-dev rulesets: no branch deletion or force push for anyone, and a pull request rule with 0 approvals that Repository admins bypass.

1. Preview: `npx @cybercris/harness-kit protect owner/repo --dry-run`
2. Get a yes. This changes repo settings, so apply only to a repo the user owns and named or just created.
3. Apply: `npx @cybercris/harness-kit protect owner/repo`. Running it again updates the same rulesets. Never disable the history guard to get a force push through; ask the user.
4. Once CI has run, gate merges with the exact job names: add `--checks "test,build"`. Matrix jobs report one name per combination.
5. Verify: `gh api repos/owner/repo/rulesets --jq ".[].name"`

Never add a status check whose job has not reported yet: it blocks every merge. Keep admin bypass and 0 approvals, or a solo developer and Dependabot deadlock. A 403 on a private repo with a free plan is a plan limit: say so and do not work around it.
