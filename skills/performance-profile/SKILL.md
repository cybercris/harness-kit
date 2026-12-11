---
name: performance-profile
description: Use when something is slow (endpoint, page, query, script, build). Measures first, finds the real bottleneck, fixes it and measures again.
---

# Performance profile

1. Define the metric and target: for example p95 latency under 300 ms, page interactive under 2 s.
2. Measure the baseline with a repeatable command or script. Run it at least 3 times.
3. Profile to find where time goes (profiler, query plan, network panel, flame graph). Do not guess.
4. Fix the top item only. Common causes: N+1 queries, missing index, work in a loop, large payloads, blocking I/O, unnecessary re-renders.
5. Measure again with the same command.
6. Stop when the target is met. Do not micro-optimize code that is not in the profile.

Report baseline, cause, change and result as numbers, plus any trade-off (memory, cache staleness, complexity).
