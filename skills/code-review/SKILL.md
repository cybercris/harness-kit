---
name: code-review
description: Use to review a diff, branch or pull request. Finds real problems ranked by severity and ignores style nitpicks.
---

# Code review

Read the whole diff, then the files around it. Report only what matters, ranked:

1. **Bugs and broken behavior**: wrong logic, unhandled null or error, race conditions, off-by-one.
2. **Security**: injection, secrets, missing auth checks, unsafe deserialization, untrusted input reaching a shell or SQL.
3. **Data and compatibility**: migrations, public API changes, breaking changes for callers.
4. **Missing tests** for the new behavior.
5. **Maintainability**: only when it will hurt soon.

For each finding: file and line, what is wrong, a concrete failure case, and a suggested fix. If you are not sure, say "unsure" and why. Do not comment on formatting a linter handles. If you find nothing important, say that plainly.
