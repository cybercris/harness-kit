# Security policy

harness-kit has no dependencies and no telemetry. It reads and writes files inside the project folder where you run it, with two exceptions that go through your own `gh` login:

- `protect` (and the step `init` offers, default no) creates or updates branch rulesets, which changes the settings of the GitHub repository.
- `check` reads the repository's rulesets when `origin` is on github.com.

The scripts a profile writes run in your CI; the dependency guardian calls `npm audit`. The files it installs (AGENTS.md, skills, prompts) instruct AI agents, so a bad instruction in them matters.

Report problems privately through GitHub: Security tab > "Report a vulnerability" on https://github.com/cybercris/harness-kit. Please do not open a public issue for security reports. Expect an answer within a week.

Supported version: the latest release on npm.
