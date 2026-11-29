# Implementation status

## Foundation milestone

- Cloudflare Worker entrypoint created.
- MCP endpoint is mounted at `/mcp` using the stateless Cloudflare Agents handler.
- Non-sensitive health endpoint is available at `/health`.
- Dependency and TypeScript configuration added.
- Secret template contains names only; no real credentials are committed.

## Not implemented yet

Authentication, organization membership, company-scoped database access, inventory entities, business tools, MCP Apps UI resources, and tenant-isolation tests are not implemented in this foundation commit. Do not connect this scaffold to real business data until those controls exist.

## Local setup

1. Install Node.js 22 or a compatible current LTS release.
2. Run `npm install` in this directory.
3. Copy `.dev.vars.example` to `.dev.vars` only when local secrets are actually provisioned.
4. Run `npm run typecheck` and `npm run dev`.
5. Verify `/health` and connect an MCP Inspector to `/mcp`.

This foundation has not yet been installed, typechecked, or deployed in a local runtime. Validate package compatibility before treating it as build-verified.
