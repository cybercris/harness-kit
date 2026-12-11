---
name: characterization-tests
description: Use before changing legacy or untested code. Pins down what the code does today with tests, so a refactor or fix cannot change behavior by accident.
---

# Characterization tests

1. Find the entry point you will change and its callers.
2. Write tests that call it with realistic inputs and assert what it returns today, even if today's output looks wrong. Name those cases "current behavior".
3. Cover the edges you can see in the code: empty input, nulls, each branch, error paths.
4. Run them. They must pass on the untouched code.
5. Only now make your change. Any test that breaks is a behavior change: decide on purpose whether it is a fix or a bug.
6. Replace "current behavior" tests with intention-revealing names once the behavior is agreed.

Report the cases covered, the odd behaviors you found, and which ones you changed on purpose.
