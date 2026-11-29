# Security notes — Stockroom Inventory

## Current controls in the repository

- Tenant data tables have PostgreSQL Row-Level Security enabled and forced.
- Policies scope reads and writes to the transaction-local `app.company_id`.
- Composite foreign keys prevent purchase orders, suppliers, products, and movements from linking records across companies.
- Runtime database access is expected to use a non-owner role without RLS bypass privileges.
- `withTenantDb` applies the company context with transaction-local `set_config(..., true)`, avoiding tenant state leaking through pooled connections.
- Company identity must be resolved from verified authentication and server-side membership, not from tool arguments.

## Important deployment requirements

1. Run migrations using a dedicated migration/owner credential; never expose it to the Worker.
2. Create a separate runtime DB role that is not a superuser, table owner, or `BYPASSRLS` role.
3. Grant that role only the required table/view privileges.
4. Do not expose a business MCP tool until OAuth/session verification and company membership resolution are implemented.
5. Do not trust caller-provided company IDs, role names, user IDs, supplier notes, or order notes as authorization.
6. Add automated cross-tenant tests before using real customer data.

## Not yet complete

Authentication/OAuth, membership resolution, tool-level role enforcement, injection tests, audit logging, and deployment secrets are not yet implemented. This document records the baseline, not a claim of completed security certification.
