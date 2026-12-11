---
name: e2e-tests
description: Use when writing or fixing end-to-end or browser tests (Playwright, Cypress, Selenium). Stable selectors, real user flows and no sleeps.
---

# End-to-end tests

- Test the few flows that make money or lose data: sign up, log in, checkout, save, delete. Leave the rest to unit tests.
- Select by role, label and visible text. Use test ids only when nothing visible works. Never CSS classes or XPath by position.
- Wait for a condition (element visible, request finished, URL changed). Never a fixed sleep.
- Each test creates its own data and does not depend on another test or on order.
- Assert the outcome the user sees and, where it matters, the stored result. A 200 response is not proof.
- Keep one flow per test. Name it as a sentence: "user can reset password".
- On failure, keep the trace, screenshot and console log.

Report which flows are covered, how long the suite takes, and anything you could not automate (CAPTCHA, email, payment) and how it is checked instead.
