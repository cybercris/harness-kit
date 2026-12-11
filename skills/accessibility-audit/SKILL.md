---
name: accessibility-audit
description: Use when building or reviewing UI (pages, forms, modals, menus, charts). Checks WCAG 2.2 AA with concrete tests (keyboard, screen reader names, contrast, zoom).
---

# Accessibility audit

Check each item and report pass, fail (with element and fix) or not applicable:

1. **Keyboard**: every action works with Tab, Shift+Tab, Enter, Space, Esc. Focus is visible and never trapped, except inside an open modal.
2. **Names**: buttons, links, inputs and icons have accessible names. Inputs have visible labels, not only placeholders.
3. **Semantics**: real `button`, `a`, headings in order, lists, landmarks. ARIA only when no native element fits.
4. **Contrast**: text 4.5:1, large text and UI parts 3:1.
5. **Zoom and reflow**: usable at 200% zoom and 320 px width, no horizontal scroll.
6. **Errors**: form errors are announced, tied to the field and say how to fix it.
7. **Motion and media**: respects reduced motion; images have alt text; video has captions.
8. **Target size**: touch targets at least 24x24 px.

Use an automated checker (axe, Lighthouse) as a first pass, but it finds only part of the issues.
