import { requireMcpAuth } from "@better-auth/mcp";
import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import type { AuthInfo } from "@modelcontextprotocol/server";
import { createAuth, type AuthEnv } from "./auth";

export interface Env extends AuthEnv {
  DATABASE_URL?: string;
}

interface WorkerExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

function createServer() {
  const server = new McpServer({ name: "stockroom-inventory", version: "0.4.0" });
  server.registerTool(
    "health_check",
    {
      description: "Check whether the authenticated Stockroom Inventory MCP service is responding.",
      inputSchema: {},
    },
    async () => ({
      content: [{
        type: "text",
        text: "Stockroom Inventory MCP service is running. Business tools are pending tenant membership mapping.",
      }],
    }),
  );
  return server;
}

const mcpServerHandler = createMcpHandler(createServer, { legacy: "reject" });

function toAuthInfo(request: Request, claims: Record<string, unknown>): AuthInfo {
  const authorization = request.headers.get("authorization") ?? "";
  const token = authorization.replace(/^(Bearer|DPoP)\s+/i, "");
  const subject = typeof claims.sub === "string" ? claims.sub : "";
  const clientId =
    (typeof claims.azp === "string" && claims.azp) ||
    (typeof claims.client_id === "string" && claims.client_id) ||
    subject;
  const scopeClaim = claims.scope;
  const scopes = Array.isArray(scopeClaim)
    ? scopeClaim.filter((scope): scope is string => typeof scope === "string")
    : typeof scopeClaim === "string" ? scopeClaim.split(/\s+/).filter(Boolean) : [];
  const expiresAt = typeof claims.exp === "number" ? claims.exp : undefined;

  if (!token || !subject || !clientId || !expiresAt) {
    throw new Error("INVALID_AUTH_CONTEXT: required verified access-token claims are missing");
  }
  return { token, clientId, scopes, expiresAt, extra: { subject } } as AuthInfo;
}

export default {
  async fetch(request: Request, env: Env, _ctx: WorkerExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/health") {
      return Response.json({
        ok: true,
        service: "stockroom-inventory-mcp",
        stage: "oauth-protected-mcp-foundation",
      });
    }

    const auth = createAuth(env, request.url);
    if (url.pathname.startsWith("/api/auth/") || url.pathname.startsWith("/.well-known/")) {
      return auth.handler(request);
    }

    if (url.pathname === "/sign-in" || url.pathname === "/consent") {
      return new Response(
        "Stockroom sign-in and OAuth consent pages are not configured yet. Do not use this endpoint with customer data.",
        { status: 503, headers: { "content-type": "text/plain; charset=utf-8" } },
      );
    }

    if (url.pathname !== "/mcp") return new Response("Not found", { status: 404 });
    if (request.method !== "POST") {
      return new Response("Method not allowed", { status: 405, headers: { allow: "POST" } });
    }
    if (!env.MCP_RESOURCE) {
      return Response.json({ error: "MCP_RESOURCE_NOT_CONFIGURED" }, { status: 503 });
    }

    const protectedHandler = requireMcpAuth(
      auth,
      async (authenticatedRequest, claims) => {
        const authInfo = toAuthInfo(authenticatedRequest, claims as Record<string, unknown>);
        return mcpServerHandler.fetch(authenticatedRequest, { authInfo });
      },
      { resource: env.MCP_RESOURCE, requiredScopes: ["mcp:tools"] },
    );
    return protectedHandler(request);
  },
};
