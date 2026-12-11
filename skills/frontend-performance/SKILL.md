---
name: frontend-performance
description: Use when a web page loads slowly, feels janky or has poor Core Web Vitals (LCP, INP, CLS). Measures and fixes the real cause.
---

# Frontend performance

1. Measure on a throttled mobile profile: LCP, INP, CLS and bundle size. Record the numbers.
2. Find the cause with the performance panel and bundle analyzer.
3. Common fixes, in order of payoff:
   - **LCP**: preload the hero image or font, serve sized and modern image formats, remove render-blocking scripts.
   - **Bundle**: code-split by route, lazy-load heavy components, drop unused libraries, avoid importing a whole library for one function.
   - **INP**: move long work off the main thread, debounce input handlers, avoid re-rendering large lists (virtualize, memoize the expensive part only).
   - **CLS**: reserve space for images, ads and late content; no layout shifts from fonts.
4. Measure again with the same profile.

Report before and after numbers and what changed. Do not add memoization everywhere; only where the profile shows it.
