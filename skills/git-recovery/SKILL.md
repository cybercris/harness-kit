---
name: git-recovery
description: Use when git is in a bad state (lost commits, wrong branch, bad merge, detached HEAD, accidental reset). Recovers work safely without making it worse.
---

# Git recovery

1. Stop and look. Run `git status`, `git log --oneline -10` and `git reflog -20`. Do not run more commands that rewrite state yet.
2. Make a safety copy: create a branch at the current HEAD (`git branch backup/<date>`). Copy uncommitted files if any matter.
3. Find the good state in the reflog and explain to the user what happened.
4. Pick the least destructive fix:
   - lost commit: `git branch rescue <sha>` or cherry-pick it
   - commit on wrong branch: cherry-pick to the right one, then revert or reset the wrong one locally
   - bad merge not pushed: `git reset --keep <sha>`; already pushed: `git revert -m 1 <merge>`
5. Ask before any command that discards work (`reset --hard`, `clean -f`, force-push).

Report the before and after state and where the backup branch is.
