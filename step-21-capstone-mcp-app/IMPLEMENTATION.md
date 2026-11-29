# Implementation status

## Repository work completed

- Cloudflare Worker + stateless MCP SDK v2 foundation.
- Public `/health` endpoint and a stateless `/mcp` endpoint restricted to POST.
- Better Auth runtime factory backed by a Cloudflare D1 binding.
- Better Auth Organization and JWT plugins plus the dedicated MCP OAuth plugin.
- `requireMcpAuth` protects the MCP route and checks the resource audience and `mcp:tools` scope.
- Basic email sign-in and sign-up pages, plus a consent page that verifies Better Auth's signed OAuth query and loads the requesting client record before displaying it.
- PostgreSQL migrations for companies, memberships, products, suppliers, stock movements, purchase orders, order items, and Better Auth organization-to-Neon company routing.
- Tenant-scoped RLS policies and same-company composite foreign keys.
- D1 membership resolver that maps Better Auth owner/admin/member roles to Stockroom manager/staff, then resolves the Neon tenant mapping.
- Tenant principal and role guard types with unit tests authored.
- Test command and Cloudflare D1 binding configuration.
- Security baseline, database setup guide, auth setup guide, and client acceptance-test plan.

## Not yet implemented or verified

- Worker-safe CIMD client-metadata transport. It is intentionally not replaced with an unsafe DNS-check-then-fetch implementation; DCR remains disabled.
- Better Auth D1 schema generation/application and D1 resource provisioning.
- Neon migration execution, runtime role provisioning, and organization/company mapping seed flow.
- Authenticated inventory MCP tools and write confirmations.
- MCP Apps UI resources/screens.
- Unit tests and TypeScript typecheck have not yet been executed; a CI workflow is being added to run them.
- The manual two-tenant RLS SQL integration check is authored but has not been run against Neon.
- End-to-end OAuth authorization from Claude/ChatGPT, Cloudflare deployment and live endpoint verification.
- Costed pricing, screenshots, and demo recording.

## Required next steps

1. Create D1 and Neon resources, apply the Better Auth schema and Neon migrations, and configure secrets outside Git.
2. Implement and security-review a Worker-safe CIMD transport before supporting current CIMD-only clients.
3. Provision Better Auth organizations and their Neon company mappings.
4. Add authenticated product, stock, supplier and purchase-order tools with role checks and confirmations.
5. Build the four MCP App screens, then add tests/evals and run the full CI suite.
6. Deploy to staging, verify OAuth and tenant isolation with two real test organizations, then prepare production handover.
