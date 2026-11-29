# Database setup and tenant safety

## Neon business database

Create a Neon PostgreSQL database. Keep its owner/migration connection string private. Apply both migrations in order:

```bash
psql "$MIGRATION_DATABASE_URL" -v ON_ERROR_STOP=1 -f migrations/0001_inventory_core.sql
psql "$MIGRATION_DATABASE_URL" -v ON_ERROR_STOP=1 -f migrations/0002_auth_organization_mapping.sql
```

Do not put either database URL in Git, screenshots, or chat.

## Runtime database role

The Worker must use a dedicated runtime role that is not a superuser, table owner, or granted `BYPASSRLS`. Example role setup (run as the database owner; replace the password through a secure secret manager):

```sql
CREATE ROLE stockroom_runtime LOGIN PASSWORD 'REPLACE_OUTSIDE_GIT';
GRANT CONNECT ON DATABASE neondb TO stockroom_runtime;
GRANT USAGE ON SCHEMA public TO stockroom_runtime;
GRANT SELECT, INSERT, UPDATE ON companies, company_members, products, suppliers,
  stock_movements, purchase_orders, purchase_order_items TO stockroom_runtime;
GRANT SELECT ON stock_balances, auth_company_map TO stockroom_runtime;
```

The runtime role must not receive INSERT, UPDATE, DELETE, or TRUNCATE on `auth_company_map`. Provisioning code with a separate trusted credential creates the mapping row after an organization and company have been created.

Set the Worker `DATABASE_URL` secret to the runtime role's connection string, not the migration owner's URL.

## Better Auth organization mapping

Better Auth's D1 `member` table is the source of truth for user membership and role. `src/membership.ts` verifies the OAuth subject against that table before it resolves the matching Neon company UUID through `auth_company_map`.

The organization ID is only a selection hint supplied by the caller; it does not grant access by itself. Better Auth D1 membership must exist for the verified user ID and selected organization ID. Roles map as follows:

- Better Auth `owner` or `admin` → Stockroom `manager`
- Better Auth `member` → Stockroom `staff`
- Unknown roles → denied

Create a row in `auth_company_map` only from a trusted onboarding/provisioning operation. Never let an ordinary MCP tool create or edit this mapping.

## Tenant transaction contract

Every business-data operation must execute through `withTenantDb`. The function sets `app.company_id` using transaction-local `set_config(..., true)`, so pooled connections do not retain a previous company's context.

Before calling it:
1. Verify the OAuth access token signature, issuer, expiry and exact audience.
2. Read the user ID only from the verified OAuth `sub` claim.
3. Check the requested organization membership in Better Auth's D1 `member` table.
4. Map the verified Better Auth role to `manager` or `staff`.
5. Resolve the organization's Neon company UUID from the read-only routing map.

Do not expose `company_id`, `user_id`, or `role` as authority-bearing MCP tool inputs.

## Onboarding

Company creation and first-manager membership require a separate, narrowly scoped onboarding transaction. Do not bypass RLS with the normal runtime role. Implement and test this in the authenticated onboarding service.

## Verification status

The Neon migrations and helper code are committed, but neither migration has been run against a Neon database. The D1 schema has not yet been generated/applied. Runtime grants, company provisioning, cross-tenant integration tests, and live deployment remain pending.
