---
name: task-breakdown
description: Use when a request is too big for one change (an epic, a vague feature, "build X"). Splits it into small vertical slices that each run, ship and can be reviewed alone.
---

# Task breakdown

1. Restate the outcome the user wants in one sentence, from the user's point of view.
2. List the slices. Each slice is vertical (UI to data if needed), runs end to end, and can be merged alone.
3. Order slices so the first one proves the riskiest assumption.
4. For each slice give: goal, files likely touched, how to verify, size (S/M/L). Split any L.
5. Mark what is out of scope for now.
6. Show the list and ask which slice to start. Build one slice at a time.

A slice that only adds a layer ("create the models", "write the API") is not a slice. Merge it with the code that uses it.
