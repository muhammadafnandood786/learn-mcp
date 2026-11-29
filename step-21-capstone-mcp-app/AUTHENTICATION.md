# Authentication and authorization design

## Decision

Use Better Auth with its Organization plugin and Cloudflare D1 for user accounts, organizations, memberships and roles. Use Better Auth's MCP OAuth plugin as the authorization server for remote MCP clients. Keep inventory records in Neon PostgreSQL with the existing tenant RLS policies.

This follows the Step 21 core stack. Do not introduce a home-grown bearer token, trust a company ID supplied by a tool caller, or enable unauthenticated Dynamic Client Registration as a shortcut.

## Required components

- Better Auth on the same Worker, backed by a Cloudflare D1 binding.
- Better Auth Organization plugin for company membership.
- Better Auth JWT plugin and MCP OAuth plugin for MCP access tokens.
- MCP SDK v2 stateless handler protected by `requireMcpAuth`.
- One canonical HTTPS resource URL, identical in Better Auth's `mcp({ resource })` and the protected-resource verifier.
- Client ID Metadata Documents (CIMD) for modern MCP client registration. On Workers, its metadata fetch transport must resolve and pin addresses, reject RFC 6890 special-use addresses, and refuse redirects. Do not use the Node transport unchanged on Workers.
- Neon remains the business-data database. A verified OAuth subject is mapped to an active organization and its server-side role before any business tool executes.

## Tenant and role mapping

The product roles are `manager` and `staff`. Better Auth's organization membership is the identity and membership source of truth. Before a tool touches Neon:

1. Verify the OAuth access token signature, issuer, expiry and exact audience for this MCP resource.
2. Read the verified subject from token claims; never from tool arguments.
3. Resolve the selected organization against the authenticated user's active membership using server-side Better Auth/D1 data.
4. Map only approved organization roles to `manager` or `staff`; deny unknown roles.
5. Build a server-only tenant principal and set `app.company_id` transaction-locally in Neon.
6. Enforce manager-only actions in the server handler, then let Neon RLS provide the final tenant boundary.

The organization-to-Neon company mapping must be explicit and unique. It must not be inferred from a caller-supplied UUID. The implementation must document and test how the D1 organization ID maps to the Neon `companies.id` UUID.

## OAuth registration policy

Prefer CIMD per the current MCP profile. Do not enable unauthenticated DCR by default: it allows arbitrary internet users to register clients and choose their displayed names/logos. If a specific legacy client requires DCR, document the compatibility need, scope it narrowly and add abuse controls before enabling it.

## Secrets and account setup

No credentials belong in Git. Required deployment configuration will include:
- D1 database binding for Better Auth.
- Better Auth secret (generated, stored as a Worker secret).
- Public canonical Worker base URL and MCP resource URL.
- Neon runtime database URL using a non-owner role with no RLS bypass.
- Separate migration database URL, used only for migrations and never by runtime tools.

Do not send secret values in chat. Configure them with Wrangler/Cloudflare secret management.

## Not yet complete

This document records the selected design, not a claim that authentication is live. The Worker does not yet serve Better Auth routes, the D1 database has not been created, the auth schema has not been migrated, CIMD's secure Worker transport is not implemented, and no OAuth client has completed an end-to-end authorization test.
