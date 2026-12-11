---
name: write-tests
description: Use when adding or changing behavior, or when asked for tests. Writes small tests that fail for the right reason and follow the style already in the repo.
---

# Write tests

1. Find an existing test next to similar code and copy its style, helpers and naming.
2. Test behavior, not implementation: inputs and outputs, not private calls.
3. One reason to fail per test. Name it by the behavior: `returns empty list when user has no orders`.
4. Cover: the happy path, one edge (empty, null, boundary) and one error path.
5. Run the new test BEFORE the fix or feature and watch it fail. A test you never saw fail proves nothing.
6. Avoid mocking what you own. Mock the network, the clock and randomness.
7. No snapshots of large objects. Assert the fields that matter.
