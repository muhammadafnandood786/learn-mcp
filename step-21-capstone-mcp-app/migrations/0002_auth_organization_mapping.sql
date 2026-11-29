-- Link Better Auth organizations to the Neon company UUID used by RLS.
-- This table contains only tenant routing metadata, not business records.
CREATE TABLE IF NOT EXISTS auth_company_map (
  auth_organization_id text PRIMARY KEY,
  company_id uuid NOT NULL UNIQUE REFERENCES companies(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_auth_company_map_company
  ON auth_company_map(company_id);

REVOKE ALL ON auth_company_map FROM PUBLIC;

-- Runtime may read the routing map after verifying membership in Better Auth/D1.
-- It must never be allowed to create or modify organization mappings.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'stockroom_runtime') THEN
    GRANT SELECT ON auth_company_map TO stockroom_runtime;
    REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON auth_company_map FROM stockroom_runtime;
  END IF;
END
$$;
