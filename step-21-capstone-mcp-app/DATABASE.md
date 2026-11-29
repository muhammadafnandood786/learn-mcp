# Database setup and tenant safety

## Apply the first migration

Create a Neon PostgreSQL database. Keep its owner/migration connection string private. From the project directory, apply:

```bash
psql "$MIGRATION_DATABASE_URL" -v ON_ERROR_STOP=1 -f migrations/0001_inventory_core.sql
```

Do not put either database URL in Git, screenshots, or chat.

## Runtime database role

The Worker must use a dedicated runtime role that is not a superuser, table owner, or granted `BYPASSRLS`. Example role setup (run as the database owner and replace the password through a secure secret manager):

```sql
CREATE ROLE stockroom_runtime LOGIN PASSWORD 'REPLACE_OUTSIDE_GIT';
GRANT CONNECT ON DATABASE neondb TO stockroom_runtime;
GRANT USAGE ON SCHEMA public TO stockroom_runtime;
GRANT SELECT, INSERT, UPDATE ON companies, company_members, products, suppliers,
  stock_movements, purchase_orders, purchase_order_items TO stockroom_runtime;
GRANT SELECT ON stock_balances TO stockroom_runtime;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO stockroom_runtime;
```

Set the Worker `DATABASE_URL` secret to the runtime role's connection string, not the migration owner's URL.

## Tenant transaction contract

Every data operation must execute through `withTenantDb`. The function sets `app.company_id` using transaction-local `set_config(..., true)`, so pooled connections do not retain a previous company's context.

The principal passed to this function must be created only after:
1. verifying the user's authentication token/session;
2. reading the requested active company from trusted auth/session state;
3. confirming that the authenticated user has a membership row for that company; and
4. loading the role from the database, not from the client request.

Do not expose `company_id`, `user_id`, or `role` as authority-bearing MCP tool inputs.

## Important onboarding note

Company creation and first-manager membership require a separate, narrowly scoped onboarding transaction. Do not bypass RLS with the normal runtime role. Implement this only in the authenticated onboarding service and test it independently.

## Verification status

Migration file and application helper are committed, but the migration has not been run against a Neon database. Runtime grants, auth integration, cross-tenant tests, and live deployment remain pending.
