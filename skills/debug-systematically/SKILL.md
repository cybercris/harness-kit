---
name: debug-systematically
description: Use when facing a bug, failing test or unexpected behavior. Forces a reproduce, hypothesize, test, fix loop instead of guessing changes.
---

# Debug systematically

1. **Reproduce.** Get the failing command or steps. If you cannot reproduce it, say so and ask for more input.
2. **Read the error fully.** Stack trace first, then the line it points to.
3. **Hypothesize.** Write 2 or 3 possible causes, most likely first.
4. **Test one hypothesis at a time** with a log, a smaller test or a debugger. Change one thing per run.
5. **Fix the cause**, not the symptom. No try/catch that hides it, no skipped test.
6. **Add a regression test** that fails without the fix.
7. **Run the full check** (see verify-before-done).

After 3 failed attempts, stop and report what you learned, what you ruled out, and what you need.
