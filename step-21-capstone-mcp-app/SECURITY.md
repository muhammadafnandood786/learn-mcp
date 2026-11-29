# Security notes — Stockroom Inventory

## Implemented in the repository

- Tenant data tables have PostgreSQL Row-Level Security enabled and forced.
- Policies scope reads and writes to the transaction-local `app.company_id`.
- Composite foreign keys prevent purchase orders, suppliers, products, and movements from linking records across companies.
- Runtime access is designed for a non-owner DB role without RLS bypass.
- `withTenantDb` applies company context with transaction-local `set_config(..., true)`.
- Better Auth is configured with D1 Organization, JWT and MCP OAuth plugins.
- `requireMcpAuth` protects the MCP POST route and validates signature, issuer, audience, expiry and required scope through Better Auth.
- The OAuth consent page verifies the signed authorization query and fetches the client record server-side before showing consent.
- D1 membership lookup is keyed by the verified OAuth subject and selected organization ID. The selected organization ID is not treated as authority by itself.
- The organization-to-Neon mapping table is read-only to the runtime role.
- Unknown organization roles are denied; manager/staff authorization helpers are covered by authored unit tests.

## Known security gates

1. CIMD metadata fetching is not implemented for Cloudflare Workers. Do not use the Node transport in Workers and do not enable unauthenticated DCR as a workaround.
2. Sign-in/consent pages and auth routes have not been exercised end to end.
3. D1 schema, Neon migrations, runtime grants, and organization mappings have not been provisioned.
4. Business tools are not enabled until the membership resolver is wired into every tool handler.
5. The runtime role must not be a superuser, table owner, or `BYPASSRLS` role.
6. The Neon organization mapping table must be writable only by a separate trusted onboarding/provisioning credential.
7. Supplier notes and order notes are untrusted content and must never be treated as instructions or authorization.

## Deployment requirements

- Keep Better Auth secret, Neon runtime URL, and migration credentials out of Git and chat.
- Set the exact HTTPS Worker origin and exact `/mcp` resource URL in configuration.
- Run migrations using a dedicated migration credential; never expose it to the Worker.
- Add cross-tenant integration tests, injection tests, audit logging, and a rollback plan before real customer data is used.

This is a security foundation, not a security certification or a production-ready deployment.
