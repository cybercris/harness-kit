---
name: python-conventions
description: Use when writing or reviewing Python code. Typing, structure, errors, packaging and testing conventions that avoid the usual agent mistakes.
---

# Python conventions

- Follow the project's tools first (ruff, black, mypy or pyright, pytest). Run them before saying done.
- Type hints on public functions. No bare `Any` without a reason. Use dataclasses or pydantic for structured data, not loose dicts.
- Small modules with clear names. No logic at import time. Entry points under `if __name__ == "__main__":`.
- Catch specific exceptions, never bare `except:`. Do not silence errors with `pass`.
- Use `pathlib` for paths, context managers for files and connections, f-strings for formatting.
- No mutable default arguments.
- Dependencies are declared in `pyproject.toml` and installed in a virtual environment; do not install globally.
- Tests with pytest: plain asserts, fixtures for setup, parametrize for cases. Mock only external boundaries.
- Async code does not call blocking functions without moving them to a thread.

Report the tools you ran and their result.
