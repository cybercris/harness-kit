---
name: verify-before-done
description: Use before saying a task is done, fixed or passing. Runs the project checks and reports evidence instead of claims.
---

# Verify before done

Never say "done", "fixed" or "should work" from reading code alone.

1. Read the Commands section of AGENTS.md.
2. Run test, lint and typecheck for what you changed. Run the build if you touched build config or exports.
3. Read the output. If anything fails, fix the cause and run again. Do not skip, delete or loosen a test.
4. Look at the final diff. Remove debug code, stray files and unrelated edits.
5. Report in this shape:
   - Ran: the commands, with pass/fail
   - Did not run: and why
   - Changed: files and one line each
   - Risk: what could still be wrong

If a check cannot run here (no network, missing service), say so instead of implying it passed.
