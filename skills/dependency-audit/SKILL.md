---
name: dependency-audit
description: Use before adding a package, when a security advisory appears, or for periodic upkeep. Checks if a dependency is needed, safe, maintained and correctly pinned.
---

# Dependency audit

Before adding a package:
1. Can the standard library or an existing dependency do it in under 30 lines? Then do not add it.
2. Check: last release date, open issues, maintainers, weekly downloads, license, install scripts, size.
3. Pin it through the lockfile. Dev tools go to dev dependencies.

For existing packages:
1. Run the ecosystem audit (`npm audit`, `pip-audit`, `cargo audit`, `govulncheck`).
2. For each finding: is the vulnerable code path reachable here? Prioritize reachable and high severity.
3. Upgrade the smallest version that fixes it. One package per commit.
4. Remove unused dependencies.

Report the decision for each package and anything left open with the reason.
