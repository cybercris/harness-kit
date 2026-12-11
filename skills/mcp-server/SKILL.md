---
name: mcp-server
description: Use when building or reviewing a Model Context Protocol (MCP) server or agent tools. Well-named tools, tight input schemas, safe side effects and useful errors.
---

# MCP server and agent tools

- Design tools around user tasks, not around your API endpoints. Fewer, well-chosen tools beat many thin wrappers.
- Name tools with a clear verb and object (`search_orders`, `create_invoice`). The description says when to use it and what it returns.
- Input schemas are strict: types, enums, required fields, limits. Validate again in the handler.
- Return compact, structured results. Paginate and truncate large outputs and say so in the result.
- Errors explain what went wrong and how to fix the call, so the model can retry correctly.
- Read-only tools are separate from tools with side effects. Destructive or external actions need confirmation and are logged.
- Never put secrets in tool results. Authenticate with the user's scoped credentials, not a shared admin key.
- Test each tool with real calls from an agent, including wrong inputs.

Report the tool list with side effects marked and the tests run.
