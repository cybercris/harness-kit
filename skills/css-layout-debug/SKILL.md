---
name: css-layout-debug
description: Use when a layout breaks (overflow, overlap, wrong alignment, element not visible, breaks at some screen widths). Debugs CSS by inspection instead of trial and error.
---

# CSS layout debug

1. Reproduce at the exact width and state. Note the smallest width where it breaks.
2. Inspect the element: computed size, box model, which rule wins and from where.
3. Find the layout owner: which parent is flex, grid, positioned or has overflow.
4. Check the usual causes:
   - flex children without `min-width: 0` overflowing
   - fixed widths or heights where content can grow
   - `position: absolute` without a positioned parent
   - z-index without a stacking context, or a new stacking context from transform or opacity
   - long words or URLs without `overflow-wrap`
   - 100vh on mobile browsers
5. Fix with the smallest rule at the right element. Avoid `!important` and magic numbers.
6. Check again at mobile, tablet and desktop widths and with longer text.

Report the cause, the rule changed and the widths checked.
