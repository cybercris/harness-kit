---
name: sql-review
description: Use when writing or reviewing SQL or ORM queries. Catches injection, N+1 queries, missing indexes, unbounded results and transaction mistakes.
---

# SQL review

- Every value is a bound parameter. Never build SQL by string concatenation with input.
- Look for N+1: queries inside loops, lazy-loaded relations in a list. Batch or join instead.
- Check the query plan (`EXPLAIN`) for queries on large tables. Filters and joins should use indexes.
- Select only needed columns. Every list query has a limit.
- Multi-step writes that must succeed together run in one transaction. Keep transactions short; no network calls inside.
- Watch for race conditions on read-then-write: use constraints, upserts or row locks.
- Nulls: `NOT IN` with nulls, `= NULL`, and counts on nullable columns behave in surprising ways.
- Deletes and updates have a WHERE clause you have checked with a SELECT first.

Report each query changed, its plan or estimated cost, and any index to add.
