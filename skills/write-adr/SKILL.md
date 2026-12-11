---
name: write-adr
description: Use when making a decision that is hard to reverse (a framework, database, provider, architecture style, public API or data model). Records it as a short Architecture Decision Record.
---

# Write an ADR

Create `docs/adr/NNNN-short-title.md` (next number) with:

- **Status**: proposed, accepted, superseded by NNNN.
- **Context**: the problem and the forces (constraints, scale, team skills, deadline). Facts, not opinions.
- **Options**: 2 or 3 real options, each with pros and cons.
- **Decision**: the choice, in one sentence.
- **Consequences**: what gets easier, what gets harder, what we now must do.
- **Revisit when**: the signal that would make us reconsider.

Keep it under one page. Never edit an accepted ADR's decision; write a new one that supersedes it. Link the ADR from the code or doc it affects.
