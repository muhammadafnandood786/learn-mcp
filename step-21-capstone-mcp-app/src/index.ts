import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import type { Env } from "./db";

interface WorkerExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

function createServer() {
  const server = new McpServer({
    name: "stockroom-inventory",
    version: "0.2.0",
  });

  server.registerTool(
    "health_check",
    {
      description: "Check whether the Stockroom Inventory MCP service is responding.",
      inputSchema: {},
    },
    async () => ({
      content: [{
        type: "text",
        text: "Stockroom Inventory MCP service is running. Inventory tools require authenticated company context and are not enabled yet.",
      }],
    }),
  );

  // Do not expose business data tools until verified authentication,
  // server-side company membership resolution, and role checks are wired in.
  return server;
}

const mcpHandler = createMcpHandler(createServer, {
  route: "/mcp",
  legacy: "stateless",
});

export default {
  async fetch(request: Request, env: Env, ctx: WorkerExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/health") {
      return Response.json({
        ok: true,
        service: "stockroom-inventory-mcp",
        stage: "database-foundation",
      });
    }

    return mcpHandler(request, env as never, ctx as never);
  },
};
