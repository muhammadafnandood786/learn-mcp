# Security notes — Stockroom Inventory

## Implemented in the repository

- Tenant data tables have PostgreSQL Row-Level Security enabled and forced.
- Policies scope reads and writes to the transaction-local `app.company_id`.
- Composite foreign keys prevent purchase orders, suppliers, products, and movements from linking records across companies.
- Runtime access is designed for a non-owner DB role without RLS bypass privileges.
- `withTenantDb` applies company context with transaction-local `set_config(..., true)`, preventing pooled connections from retaining a previous tenant's context.
- `resolveTenantPrincipal` checks the verified user identity against the requested company's membership under RLS and loads the role from the database.
- Company identity must be resolved from verified authentication and server-side membership, not from tool arguments.

## Deployment requirements

1. Run migrations using a dedicated migration/owner credential; never expose it to the Worker.
2. Create a separate runtime DB role that is not a superuser, table owner, or `BYPASSRLS` role.
3. Grant that role only the required table/view privileges.
4. Do not expose a business MCP tool until OAuth/session verification and company membership resolution are implemented.
5. Do not trust caller-provided company IDs, role names, user IDs, supplier notes, or order notes as authorization.
6. Add automated cross-tenant tests before using real customer data.

## Not yet complete

Authentication/OAuth, membership resolution, tool-level role enforcement, injection tests, audit logging, and deployment are not implemented. This is a baseline, not a security certification.
