# Contributing

Thanks for helping. The bar is "small, specific, tested by a real run".

## Adding a skill

1. Create `skills/<name>/SKILL.md`. The folder name must match `name` in the frontmatter.
2. Frontmatter needs `name` and a `description` that says **when** to use it (at least 40 characters).
3. Keep it under 60 lines. Numbered steps, concrete, no filler.
4. Say what the agent must report, so the result can be checked.
5. Run `npm test`. It validates every skill.
6. In the PR, say which agent you tried it with and what mistake it prevented.

## Adding a prompt

A `prompts/<name>.md` file. Placeholders go in `[BRACKETS]`. One job per prompt.

## Code

Plain Node (>=18), ESM, no dependencies. Add a test in `test/` for any CLI behavior you change.

## Do not include

Company-specific content, secrets, or anything you do not have the right to share.
