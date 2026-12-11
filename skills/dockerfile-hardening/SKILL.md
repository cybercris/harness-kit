---
name: dockerfile-hardening
description: Use when writing or reviewing a Dockerfile or container setup. Small, reproducible, non-root images that build fast and run safely.
---

# Dockerfile hardening

- Pin the base image to a specific version (and digest for production). Prefer slim or distroless images.
- Multi-stage build: compile and test in a build stage, copy only the output to the runtime stage.
- Copy dependency manifests and install before copying source, so layers cache.
- Install production dependencies only in the runtime image. No compilers, package managers or dev tools at runtime when avoidable.
- Run as a non-root user. Do not need write access to the app folder.
- No secrets in the image, build args or layers. Use runtime env or build secrets.
- Keep a `.dockerignore` (`.git`, `node_modules`, `.env*`, build output, tests if unused).
- Define a health check and handle SIGTERM for graceful shutdown.
- Start the app directly (`CMD ["node", "dist/server.js"]`), not through a dev tool or shell wrapper.

Report image size, user, and anything that still runs as root.
