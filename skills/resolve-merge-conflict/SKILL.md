---
name: resolve-merge-conflict
description: Use when a merge or rebase stops on conflicts. Resolves each conflict by understanding both sides instead of picking one blindly.
---

# Resolve merge conflict

1. List the conflicted files (`git status`). Do not start editing before you know the scope.
2. For each conflict, read what each side intended: check `git log` for both branches on that file.
3. Combine the intents. Picking "ours" or "theirs" for a whole file is allowed only when one side is clearly obsolete; say why.
4. Watch for silent conflicts: a renamed function on one side and a new call on the other, changed signatures, moved files.
5. Remove every conflict marker. Search for `<<<<<<<`, `=======`, `>>>>>>>`.
6. Run the full checks before continuing the merge or rebase.

Never force-push a shared branch to "fix" a conflict. Report each file and how it was resolved.
