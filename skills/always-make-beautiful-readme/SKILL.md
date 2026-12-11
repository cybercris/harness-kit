---
name: always-make-beautiful-readme
description: Use whenever you create, rewrite or review a README, a repo landing page or a project docs intro. Builds a README that looks designed and reads like a person wrote it, using the patterns of repos people star such as i-have-adhd, gum and PowerToys.
---

# Always make a beautiful README

Goal: in 10 seconds a stranger knows what it is, sees it work, and can run it.

## Order, top to bottom
1. Centered logo or banner that works on dark and light. Under it, one tagline in plain words: what it does, for whom.
2. At most 5 badges (license, version, CI). Delete any that shows failing.
3. Language switcher only if translations exist.
4. Proof before prose: a Before/After table, a 15 to 30 second GIF, or one real screenshot. Never a mock.
5. Install: one copy-paste block, 3 commands at most. For agent skills, a prompt the reader pastes into their agent.
6. What it does: 2 or 3 sentences, then a short numbered list (10 items max).
7. How it differs: name the alternatives honestly.
8. Limits and status: what does not work yet.
9. Configure, Contributing, Credits, License. One or two lines each.

## Human voice
- Short sentences, concrete numbers, first person where it fits, one honest aside.
- Say what it does before what it is.
- Banned words: powerful, seamless, robust, leverage, revolutionary, "in today's world", "let's dive in".
- Banned shapes: lists of three adjectives, long dashes, an emoji on every heading (3 emoji total at most), a closing summary.

## Design details
- Center only the header block. Left-align the rest.
- Tables for comparisons. `<details>` for long install variants. A table of contents only past 5 sections.
- Images get a width, alt text and a transparent background, or `<picture>` for both themes.
- One H1. Headings in sentence case.
- Keep it near 120 lines and move depth to `docs/`.

## Check before done
- Render it and look at it. Every link and image resolves.
- Every command was copied from a real run.
- A friend outside the field can say what it is after 10 seconds.
- A README in another language is a translation of this one, not a new one.

## Do not
- Invent stars, users, benchmarks or badges.
- Claim a feature nobody ran.
- Paste the whole API into the README.
