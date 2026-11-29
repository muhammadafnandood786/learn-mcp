# Deployment and release checklist

## Environments

The Wrangler config defines separate Cloudflare Workers:
- Staging: `learn-mcp-step-21-staging`
- Production: `learn-mcp-step-21`

Each environment requires its own D1 database, KV namespace, Better Auth secret, Neon runtime URL and restricted onboarding URL. Do not point staging at production data.

## Provision each environment

For each environment, create:
- One D1 database (`stockroom-auth-staging` or `stockroom-auth-production`).
- One KV namespace for supplier cache.
- One Neon database/branch with migrations `0001` and `0002`.
- A runtime role with only the grants in `DATABASE.md`.
- An onboarding role with only EXECUTE on `provision_stockroom_company(text,text)`.

Copy each returned D1 ID and KV namespace ID into the matching section of `wrangler.jsonc`. Replace each `BASE_URL` and `MCP_RESOURCE` with the actual Worker origin and exact `/mcp` URL.

Apply the generated Better Auth D1 migration separately in each environment:

```bash
npx wrangler d1 migrations apply stockroom-auth-staging --env staging --remote
npx wrangler d1 migrations apply stockroom-auth-production --env production --remote
```

Apply Neon SQL migrations `0001` through `0004` to the matching Neon environment.

## Secrets

Set secrets separately for each environment:

```bash
npx wrangler secret put BETTER_AUTH_SECRET --env staging
npx wrangler secret put DATABASE_URL --env staging
npx wrangler secret put ONBOARDING_DATABASE_URL --env staging

npx wrangler secret put BETTER_AUTH_SECRET --env production
npx wrangler secret put DATABASE_URL --env production
npx wrangler secret put ONBOARDING_DATABASE_URL --env production
```

- `BETTER_AUTH_SECRET`: unique strong random value per environment.
- `DATABASE_URL`: non-owner runtime role, no RLS bypass.
- `ONBOARDING_DATABASE_URL`: restricted login role with only execute permission on the provisioning function.

## CI and deployment

`.github/workflows/step-21-ci.yml` runs TypeScript checks and unit tests on pushes and pull requests.

`.github/workflows/step-21-deploy.yml` is manual. Add GitHub repository or environment secrets:
- `CLOUDFLARE_API_TOKEN` with Workers, D1 and KV permissions required for deploy.
- `CLOUDFLARE_ACCOUNT_ID`.

Configure GitHub Environment protection for `production` so a reviewer must approve production deployment. Deploy to staging first, verify the OAuth flow, tenant isolation, MCP Apps and health endpoint, then dispatch production.

## Rollback

Cloudflare Workers versions are immutable deployments. If a release fails:
1. Stop further production dispatches.
2. Use Cloudflare Workers Versions/Rollbacks to restore the last known-good version.
3. Keep database migrations backward-compatible; do not drop columns/tables in the same release that stops using them.
4. Re-run the smoke tests against the rolled-back Worker.

## Current status

The environment structure and manual deploy workflow are authored. The Better Auth D1 schema migration is generated and committed. Resource IDs, secrets, remote D1 migration application, Neon databases, deployment, rollback rehearsal and live endpoint verification remain pending. Do not treat a successful Worker deployment as OAuth readiness: the Worker-safe CIMD transport is a separate release gate documented in `CIMD_WORKER_DECISION.md`. Do not enable production client registration until its pinned-IP/TLS acceptance tests pass on the deployed Workers edge.
