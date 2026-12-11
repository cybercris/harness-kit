---
name: release-notes
description: Use when preparing a release, version bump or changelog entry. Picks the semver bump and writes notes users understand.
---

# Release notes

1. List changes since the last tag: `git log <last-tag>..HEAD --oneline` plus merged PRs.
2. Group them: Breaking, Added, Changed, Fixed, Security. Drop internal noise (refactors, CI, typos) unless users notice it.
3. Pick the version: breaking change is major, new feature is minor, fix only is patch. Before 1.0, breaking is minor.
4. Write each line in user terms: what they can do now or what stopped breaking. Link the PR or issue.
5. For each breaking change, add the migration step.
6. Update the version in every place it lives (package files, constants, docs) and the CHANGELOG.

Do not tag, publish or push without the user's confirmation. Report the proposed version and notes.
