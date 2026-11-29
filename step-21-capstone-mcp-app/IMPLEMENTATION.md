# Implementation status

## Repository work completed

- Cloudflare Worker + stateless MCP SDK v2 foundation.
- `/mcp` endpoint handler and `/health` endpoint.
- PostgreSQL migration for companies, memberships, products, suppliers, stock movements, purchase orders, and order items.
- Tenant-scoped RLS policies and same-company composite foreign keys.
- Tenant principal and role guard types.
- Server-side company membership resolver and transaction-scoped Neon tenant DB helper.
- Security baseline, database setup guide, and client acceptance-test plan.

## Not yet implemented or verified

- Authentication/OAuth token verification and wiring verified auth claims into the company membership resolver.
- MCP inventory business tools and write confirmations.
- MCP Apps UI resources/screens.
- Automated unit tests and executed integration tests.
- A manual two-tenant RLS SQL integration check is authored at `tests/tenant-rls.sql` but has not been run against Neon.
- Migration execution against a provisioned Neon database.
- Cloudflare deployment and live endpoint verification.
- Costed pricing, screenshots, and demo recording.
- Local dependency installation and TypeScript typecheck.

## Required next steps

1. Provision Neon and Cloudflare accounts and store secrets outside Git.
2. Apply the migration with a dedicated migration credential.
3. Create a non-owner runtime role without RLS bypass.
4. Implement authentication and membership resolution before exposing data tools.
5. Add tests proving tenant isolation and role restrictions.
6. Run typecheck, integration tests, deploy to staging, and verify the live MCP endpoint.
