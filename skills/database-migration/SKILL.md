---
name: database-migration
description: Use when changing a database schema or migrating data. Safe, reversible, zero-downtime migrations that will not lock tables or lose data.
---

# Database migration

1. Write the migration with the project's migration tool. Never edit a migration that already ran in any shared environment.
2. Make it backwards compatible with the code currently deployed (expand, then contract):
   - add nullable columns or columns with defaults; backfill; then add constraints
   - rename = add new, dual-write, backfill, switch reads, drop old in a later release
3. Large tables: add indexes concurrently where supported, backfill in batches, avoid long locks.
4. Write the down migration, or say clearly why it is irreversible.
5. Run up, down and up again on a copy with realistic data. Time it.
6. Data migrations are idempotent and log how many rows they touched.

Report lock risk, run time, rollback plan and any step that needs a separate deploy.
