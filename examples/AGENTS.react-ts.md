# Project rules

Stack: Node.js + TypeScript + React

## Commands
- Test: `pnpm test`
- Lint: `pnpm lint`
- Typecheck: `pnpm typecheck`
- Build: `pnpm build`

## Definition of done
1. test, lint and typecheck ran and passed.
2. New behavior has a test.
3. The diff contains only what was asked.
4. You listed what you ran and what you did not.

## Working style
- More than 3 files or unclear scope: plan first, wait for a yes.
- Read a similar component before writing a new one.

## Boundaries
- Ask before adding a dependency or changing a public API.
- Never edit `src/generated/`.

## Rules
- Use `pnpm`, never `npm`.
- New component: function component, typed props, no `any`.
- Query by role and text in tests, not by class name.
- Never skip or delete a failing test to make it green.
