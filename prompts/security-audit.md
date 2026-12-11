Audit [AREA, e.g. "the auth and file upload code"] for security problems.

Check input validation and encoding (SQL, shell, HTML, paths, URLs), authentication and authorization on every route, secrets in code or logs, sensitive data in errors and logs, SSRF on outbound requests, upload handling and dependencies with known advisories. Report findings by severity with file, line, a concrete attack scenario and a fix. Do not change code yet.
