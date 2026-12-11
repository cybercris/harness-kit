Change the database: [SCHEMA CHANGE, e.g. "split users.name into first_name and last_name"].
Table size: [ROWS, APPROXIMATE].

Plan it as expand then contract so the currently deployed code keeps working. Write the migration and its down step, backfill in batches if needed, and test up, down, up on a copy. Tell me the lock risk, the run time and which steps need a separate deploy. Do not run it against any shared database.
