---
name: market-truth-check
description: Use before building any new product, tool or library, and whenever someone says nobody does this or there is no competitor. Tries to prove that false with real searches, scores the idea from 0 to 10 and discards anything below 8.
---

# Market truth check

"I did not find it" is not "it does not exist". Run this before the first scaffold.

1. Write the sentence: `Nobody does X`, where X is what a buyer pays for, not "uses AI".
2. Search in the buyer's language first, then English. At least 6 queries across 3 vocabularies: the problem, the solution category, X as a feature name.
3. Search where products live: app stores, GitHub, Product Hunt, news from the last 30 days. Open the top results.
4. Build a table of at least 5 rows: name, URL, does it do X (yes, no, unknown, with the page that says so), price. Marketing pages are claims, write "per vendor".
5. Red-team yourself with 3 more searches whose only goal is to prove step 1 false. Zero results is a red flag, not an opportunity.
6. Name the differentiator a buyer pays for. "AI" or "a nicer UI" is a feature a rival ships in weeks.

## Score (only when the goal is a startup)
Score 0 to 10, each with one line of evidence: pain, white space, money, moat, size, reach.
- Total is the average, rounded down.
- Any criterion at 3 or less caps the total at 5. Moat or money at 5 or less caps it at 6. A "yes" row caps it at 4.
- Below 8: discard, name the weakest criterion, propose the next idea.
- 8 or more: run a cheap experiment with a number, not the build.

## Output
```
Verdict: kill | narrow | build
Score: N/10 -> proceed | discard
Refuted by: <names and URLs> | survived N searches
Searched on: <date>
```

## Do not
- Write "no competitors found" without the table.
- Treat an approved plan or a "go ahead" as passing this check.
- Cite a competitor you did not open.
