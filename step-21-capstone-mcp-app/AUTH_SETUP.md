# Cloud setup checklist

This repository can be prepared from GitHub, but cloud resources must be created in the owner's Cloudflare and Neon accounts. Do not commit secrets.

## 1. Cloudflare D1 and KV

From a terminal with Wrangler authenticated to the correct Cloudflare account:

```bash
npx wrangler login
npx wrangler d1 create stockroom-auth
npx wrangler kv namespace create SUPPLIER_CACHE
```

Copy the D1 database ID into `wrangler.jsonc` at `d1_databases[0].database_id`. Copy the KV namespace ID into `kv_namespaces[0].id`. Keep the binding names `AUTH_DB` and `SUPPLIER_CACHE`.

## 2. Generate and apply Better Auth schema

The schema-generation-only configuration is `src/auth.schema.ts`. Use the Better Auth CLI to generate the SQLite/D1-compatible schema, then place the generated SQL under `d1/migrations`:

```bash
npx auth@latest generate --config src/auth.schema.ts
npx wrangler d1 migrations apply stockroom-auth --remote
```

Review the generated SQL before applying it. If the CLI writes a different output path or requires an output option in its installed version, use that version's help output and place the SQL under `d1/migrations`. Do not hand-write Better Auth's internal plugin tables from memory.

## 3. Worker configuration and secrets

Set `BASE_URL` to the deployed Worker origin and `MCP_RESOURCE` to that same origin plus `/mcp`. These values must exactly match the public HTTPS URLs.

Set secrets through Wrangler (not GitHub files):

```bash
npx wrangler secret put BETTER_AUTH_SECRET
npx wrangler secret put DATABASE_URL
npx wrangler secret put ONBOARDING_DATABASE_URL
```

Generate a strong random Better Auth secret locally. `DATABASE_URL` must use the dedicated Neon runtime role, not the migration owner.

## 4. Neon

Create the Neon database, apply SQL migrations `0001`, `0002` and `0003` from `migrations/`, create the restricted runtime/onboarding roles, and configure `DATABASE_URL` plus `ONBOARDING_DATABASE_URL` as above. Keep `MIGRATION_DATABASE_URL` local to the migration operator; never add it as a Worker secret.

## 5. Remaining production gates

Before enabling customer data: complete and review Worker-safe CIMD, trusted organization onboarding and mapping, role checks, cross-tenant tests, and an end-to-end OAuth test in Claude and ChatGPT. Do not enable unauthenticated DCR to bypass the missing CIMD transport.
