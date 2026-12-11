---
name: react-ts-conventions
description: Use when writing or reviewing React with TypeScript. Component, state, effects, typing and accessibility conventions that avoid the usual agent mistakes.
---

# React + TypeScript conventions

- Function components and hooks only. One component per file, named like the file.
- Props typed with a `type` or `interface`. No `any`; use `unknown` and narrow. No non-null `!` without a comment.
- Derive values during render instead of copying props into state. Lift state only as far as needed.
- `useEffect` is for syncing with the outside world. Do not use it to compute values or react to events. Always clean up subscriptions and timers.
- Keys are stable ids, never array indexes for lists that change.
- Data fetching goes through the project's existing data layer. Do not add a new fetching library.
- Accessibility: real `button` and `a` elements, labels on inputs, alt text, visible focus, contrast of at least 4.5:1, keyboard reachable.
- Follow the project's styling approach. Do not mix two.
- Test with the user's view: query by role and text, not by class names.
