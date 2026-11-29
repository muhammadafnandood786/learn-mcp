import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { z } from "zod";

function createServer() {
  const server = new McpServer({
    name: "stockroom-inventory",
    version: "0.1.0",
  });

  server.registerTool(
    "health_check",
    {
      description: "Check whether the Stockroom Inventory MCP service is responding.",
      inputSchema: {},
    },
    async () => ({
      content: [{ type: "text", text: "Stockroom Inventory MCP service is running. Business data tools are not enabled yet." }],
    }),
  );

  // Business tools will be registered only after authenticated company context,
  // tenant-scoped repository access, and authorization checks are implemented.
  // Never accept a company ID from tool arguments as proof of authorization.

  return server;
}

const mcpHandler = createMcpHandler(createServer, {
  route: "/mcp",
  legacy: "stateless",
});

export default {
  async fetch(request: Request, env: unknown, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/health") {
      return Response.json({ ok: true, service: "stockroom-inventory-mcp", stage: "foundation" });
    }

    return mcpHandler(request, env as never, ctx);
  },
} satisfies ExportedHandler;
