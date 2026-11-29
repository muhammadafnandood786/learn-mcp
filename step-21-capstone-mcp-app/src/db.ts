import { Pool, neonConfig } from "@neondatabase/serverless";
import type { TenantPrincipal } from "./tenant";
import { assertTenantPrincipal } from "./tenant";

export interface Env {
  DATABASE_URL?: string;
}

type NeonClient = Awaited<ReturnType<Pool["connect"]>>;

neonConfig.webSocketConstructor = WebSocket;

let pool: Pool | undefined;

function getPool(env: Env): Pool {
  if (!env.DATABASE_URL) {
    throw new Error("DATABASE_NOT_CONFIGURED: set DATABASE_URL as a Worker secret");
  }
  if (!pool) {
    pool = new Pool({ connectionString: env.DATABASE_URL, max: 5 });
  }
  return pool;
}

/**
 * Run all work inside one transaction with a transaction-local tenant setting.
 * principal must come from verified auth + a server-side membership lookup.
 * Never construct it from MCP tool input.
 */
export async function withTenantDb<T>(
  env: Env,
  untrustedPrincipal: TenantPrincipal,
  work: (client: NeonClient) => Promise<T>,
): Promise<T> {
  const principal = assertTenantPrincipal(untrustedPrincipal);
  const client = await getPool(env).connect();

  try {
    await client.query("BEGIN");
    await client.query("SELECT set_config('app.company_id', $1, true)", [principal.companyId]);
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch {
      // Preserve the original database error; release the connection below.
    }
    throw error;
  } finally {
    client.release();
  }
}
