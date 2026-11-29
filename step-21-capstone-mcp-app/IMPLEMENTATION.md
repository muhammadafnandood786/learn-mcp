# Implementation status

## Repository work completed

- Cloudflare Worker + stateless MCP SDK v2 foundation.
- `/mcp` endpoint handler and `/health` endpoint.
- PostgreSQL migration for companies, memberships, products, suppliers, stock movements, purchase orders, and order items.
- Tenant-scoped RLS policies and same-company composite foreign keys.
- Tenant principal and role guard types.
- Server-side company membership resolver and transaction-scoped Neon tenant DB helper.
- Authentication architecture decision documented in `AUTHENTICATION.md`: Better Auth + D1 Organization plugin + MCP OAuth, with CIMD preferred and no insecure unauthenticated DCR shortcut.
- Unit tests authored for tenant identity validation and manager/staff role guards.
- Test script added: `npm run test`.

## Not yet implemented or verified

- Better Auth runtime configuration, D1 binding/database creation, auth schema migration, sign-in/consent pages, and secure CIMD Worker transport.
- Wiring verified OAuth claims and Better Auth organization membership into the Neon tenant principal. The D1 organization-to-Neon company mapping is still to be implemented.
- MCP inventory business tools and write confirmations.
- MCP Apps UI resources/screens.
- Unit tests have been authored but not executed; integration tests are not yet run.
- A manual two-tenant RLS SQL integration check is authored at `tests/tenant-rls.sql` but has not been run against Neon.
- Migration execution against a provisioned Neon database.
- Cloudflare deployment and live endpoint verification.
- Costed pricing, screenshots, and demo recording.
- Dependency installation and TypeScript typecheck.

## Required next steps

1. Create the D1 database and Neon project/branch; configure secrets outside Git.
2. Generate and apply the Better Auth schema to D1.
3. Implement and test OAuth authorization, token verification, organization membership mapping and the Neon tenant context.
4. Apply the Neon migration with a dedicated migration credential and create a non-owner runtime role without RLS bypass.
5. Add authenticated inventory tools and manager-only purchasing actions.
6. Run typecheck, unit and cross-tenant integration tests, deploy to staging, and verify the live MCP endpoint.
