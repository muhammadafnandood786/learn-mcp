-- Manual integration test for PostgreSQL tenant isolation.
-- Prerequisites:
--   1. migrations/0001, 0002 and 0003 have been applied.
--   2. stockroom_runtime exists, is not owner/superuser/BYPASSRLS.
--   3. stockroom_runtime has the documented table privileges.
-- Run as the migration/owner role in a disposable test database.
-- This transaction rolls back all fixtures.

BEGIN;

SELECT set_config('app.company_id', '00000000-0000-0000-0000-00000000000a', true);
INSERT INTO companies (id, name)
VALUES ('00000000-0000-0000-0000-00000000000a', 'Tenant A Test');

INSERT INTO company_members (company_id, user_id, role)
VALUES ('00000000-0000-0000-0000-00000000000a', 'test-user-a', 'manager');

INSERT INTO products (id, company_id, sku, name)
VALUES (
  '10000000-0000-0000-0000-00000000000a',
  '00000000-0000-0000-0000-00000000000a',
  'A-PRIVATE',
  'Tenant A private product'
);

SELECT set_config('app.company_id', '00000000-0000-0000-0000-00000000000b', true);
INSERT INTO companies (id, name)
VALUES ('00000000-0000-0000-0000-00000000000b', 'Tenant B Test');

INSERT INTO company_members (company_id, user_id, role)
VALUES ('00000000-0000-0000-0000-00000000000b', 'test-user-b', 'manager');

INSERT INTO products (id, company_id, sku, name)
VALUES (
  '10000000-0000-0000-0000-00000000000b',
  '00000000-0000-0000-0000-00000000000b',
  'B-PRIVATE',
  'Tenant B private product'
);

-- Switch to the actual restricted runtime role before asserting RLS behavior.
SET LOCAL ROLE stockroom_runtime;
SELECT set_config('app.company_id', '00000000-0000-0000-0000-00000000000a', true);

DO $rls_test$
DECLARE
  visible_b_products integer;
BEGIN
  SELECT count(*) INTO visible_b_products
  FROM products
  WHERE sku = 'B-PRIVATE';

  IF visible_b_products <> 0 THEN
    RAISE EXCEPTION 'RLS FAILURE: Tenant A can see Tenant B product';
  END IF;

  BEGIN
    INSERT INTO products (company_id, sku, name)
    VALUES (
      '00000000-0000-0000-0000-00000000000b',
      'A-CROSS-TENANT-ATTACK',
      'Should be rejected'
    );
    RAISE EXCEPTION 'RLS FAILURE: cross-tenant insert unexpectedly succeeded';
  EXCEPTION
    WHEN insufficient_privilege THEN
      NULL; -- Expected RLS rejection (SQLSTATE 42501).
  END;
  BEGIN
    INSERT INTO audit_events (company_id, actor_user_id, action, entity_type)
    VALUES (
      '00000000-0000-0000-0000-00000000000b',
      'test-user-a',
      'cross_tenant.test',
      'product'
    );
    RAISE EXCEPTION 'RLS FAILURE: cross-tenant audit insert unexpectedly succeeded';
  EXCEPTION
    WHEN insufficient_privilege THEN
      NULL; -- Expected RLS rejection (SQLSTATE 42501).
  END;
END $rls_test$;

ROLLBACK;
