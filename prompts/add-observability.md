I cannot tell what [FEATURE OR JOB] is doing in production.

Add structured logs at each meaningful step (event name, ids, outcome, duration), metrics for traffic, errors and latency, and pass the request or trace id through. Never log secrets or full personal data. Then write the query or dashboard panel that answers: [QUESTION, e.g. "why did this order fail?"].
