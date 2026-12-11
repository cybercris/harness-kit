---
name: safe-refactor
description: Use when restructuring, renaming or cleaning up code without changing behavior. Keeps each step small and verified.
---

# Safe refactor

1. Confirm tests cover the area. If they do not, write characterization tests first and commit them separately.
2. Make one kind of change per step: rename, extract, move, or inline. Never mix with behavior changes.
3. Run the tests after every step. If red, undo the step instead of debugging forward.
4. Keep public names and signatures stable unless the task is to change them. If you must, list every caller you updated.
5. Do not reformat files you are not changing.
6. Finish with the diff stat. If it is bigger than the plan, explain why.
