# Authentication and authorization

## Current implementation

- Better Auth is configured in `src/auth.ts` with Cloudflare D1, the Organization plugin, JWT plugin and the dedicated MCP OAuth plugin.
- The Worker serves Better Auth endpoints under `/api/auth/*` and OAuth discovery endpoints under `/.well-known/*`.
- `/mcp` accepts only HTTP POST and is wrapped by `requireMcpAuth`.
- Access tokens are checked for signature, issuer, expiry, audience and the required `mcp:tools` scope by Better Auth's protected-resource helper.
- The verified OAuth subject is projected into MCP `AuthInfo.extra.subject`.
- `src/membership.ts` checks the verified subject against the Better Auth D1 `member` table and maps the approved role to the Stockroom role.
- Neon `auth_company_map` stores a read-only mapping from Better Auth organization ID to the Neon company UUID.

## Required setup

1. Create a Cloudflare D1 database named `stockroom-auth` and replace the placeholder ID in `wrangler.jsonc`.
2. Generate the Better Auth schema from `src/auth.schema.ts` using the Better Auth CLI, save it under `d1/migrations`, and apply it to D1.
3. Set `BETTER_AUTH_SECRET` and `DATABASE_URL` as Worker secrets.
4. Set `BASE_URL` and `MCP_RESOURCE` to the actual HTTPS Worker URL and its exact `/mcp` URL.
5. Apply the Neon migrations and create a non-owner runtime role with no RLS bypass.
6. Provision a Neon company and a corresponding `auth_company_map` row for each Better Auth organization.

## Role mapping

Better Auth's default Organization roles are mapped to product roles:

- `owner` and `admin` → `manager`
- `member` → `staff`
- Any other role → denied

The organization ID is a membership-selection hint only. The D1 query must confirm the verified OAuth subject is a member of that organization before the server resolves its Neon company.

## Client registration security

CIMD is the recommended current MCP client registration method. Its secure metadata fetch transport is not yet implemented for Cloudflare Workers. The Node-only `fetchClientMetadataResource` transport must not be copied into Workers because it does not provide the required address pinning boundary.

Dynamic Client Registration remains disabled. Until a Worker-safe CIMD transport and user-facing login/consent pages are complete, OAuth discovery may be served but a full interactive client authorization flow is not ready for production.

## Known blockers

- User-facing sign-in and consent pages are placeholders (503); they must be implemented with Better Auth's OAuth client plugin and signed `oauth_query` handling.
- CIMD Worker transport is not implemented; DCR is deliberately disabled.
- Better Auth D1 schema is not generated or applied yet.
- No D1 database or Neon project is provisioned.
- Organization-to-company mappings are not populated.
- No end-to-end OAuth client authorization test has been run.

This is an implementation foundation, not a production-ready authentication deployment.
