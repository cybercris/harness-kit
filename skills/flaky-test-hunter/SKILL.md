---
name: flaky-test-hunter
description: Use when a test passes and fails without code changes, fails only in CI, or fails only when run with other tests. Finds the source of nondeterminism instead of adding retries.
---

# Flaky test hunter

1. Run the test alone many times (for example 20) and record pass/fail. Then run it with the full suite.
2. Classify the cause:
   - **Time**: real clock, timezones, dates near midnight, sleeps.
   - **Order**: shared state, globals, a database or file left by another test.
   - **Async**: missing await, race between promises, timers not flushed.
   - **Environment**: network, ports, locale, file system case, CPU speed in CI.
   - **Randomness**: unseeded random data, unordered maps or sets compared as lists.
3. Prove the cause by making the failure happen on purpose (fixed seed, forced order, fake slow call).
4. Fix the cause: fake clock, isolated state, awaited promises, seeded data, sorted comparisons.
5. Run it 20 times again.

Never add retries, longer timeouts or skip markers as the fix. Report the cause, the proof and the run counts before and after.
