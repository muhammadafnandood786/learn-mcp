# Authentication and authorization

## Current implementation

- Better Auth is configured in `src/auth.ts` with Cloudflare D1, the Organization plugin, JWT plugin and dedicated MCP OAuth plugin.
- The Worker serves Better Auth endpoints under `/api/auth/*` and discovery endpoints under `/.well-known/*`.
- `/mcp` accepts only HTTP POST and is wrapped by `requireMcpAuth`.
- Access tokens are checked for signature, issuer, expiry, audience and the required `mcp:tools` scope.
- Verified OAuth subject is projected into MCP `AuthInfo.extra.subject`.
- Email sign-in and sign-up pages forward the signed OAuth query. The consent page verifies the signed query server-side, retrieves the client record and displays the requested scopes and redirect destination.
- `src/membership.ts` checks the verified subject against the Better Auth D1 `member` table and maps approved roles.
- Neon `auth_company_map` stores a read-only mapping from Better Auth organization ID to Neon company UUID.

## Required setup

1. Create a Cloudflare D1 database named `stockroom-auth` and replace the placeholder ID in `wrangler.jsonc`.
2. Generate the Better Auth schema from `src/auth.schema.ts` using the Better Auth CLI, save it under `d1/migrations`, and apply it to D1.
3. Set `BETTER_AUTH_SECRET` and `DATABASE_URL` as Worker secrets.
4. Set `BASE_URL` and `MCP_RESOURCE` to the actual HTTPS Worker URL and its exact `/mcp` URL.
5. Apply the Neon migrations and create a non-owner runtime role with no RLS bypass.
6. Provision a Neon company and corresponding `auth_company_map` row for each Better Auth organization.

## Role mapping

Better Auth's default Organization roles map to product roles: `owner` and `admin` become `manager`; `member` becomes `staff`; all other roles are denied. Organization ID is a selection hint only; D1 membership for the verified OAuth subject must be confirmed first.

## Client registration security

CIMD is the recommended current MCP client registration method. Its secure metadata fetch transport is not yet implemented for Cloudflare Workers. The Node-only transport must not be copied into Workers because it does not provide the required address-pinning boundary.

Dynamic Client Registration remains disabled. Until a Worker-safe CIMD transport is added and tested, current CIMD-based client authorization is not ready for production. Do not enable unauthenticated DCR as a shortcut.

## Known blockers

- Better Auth D1 schema is not generated or applied yet.
- No D1 database or Neon project is provisioned.
- Organization-to-company mappings are not populated.
- OAuth flow, sign-in/consent screens and token verification have not passed an end-to-end client test.
- Inventory tools remain disabled until every tool is wired through the D1 membership resolver and Neon RLS transaction helper.

This is an implementation foundation, not a production-ready authentication deployment.
