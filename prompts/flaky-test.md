This test is flaky: [TEST NAME]. It fails [HOW OFTEN / WHERE, e.g. "1 in 10 runs, only in CI"].

Run it alone 20 times and with the full suite, then find the source of nondeterminism (time, order, async, environment, randomness). Prove it by forcing the failure, fix the cause, and run it 20 times again. No retries, longer timeouts or skip markers.
