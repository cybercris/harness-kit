[THING] is slow: [NUMBER NOW, e.g. "p95 1.8 s"]. Target: [NUMBER].

Measure a repeatable baseline first (3 runs), profile to find where the time goes, fix only the top cause, and measure again with the same command. Show the numbers before and after and any trade-off. Do not optimize code that is not in the profile.
