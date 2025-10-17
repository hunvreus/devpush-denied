type D1Prepared = { bind: (...values: unknown[]) => { run: () => Promise<unknown> } };
type D1Database = { prepare: (query: string) => D1Prepared };
export interface Env {
  DB: D1Database;
  WEBHOOK_TOKEN?: string;
}

type AccessPayload = {
  email: string;
  provider: string;
  ip?: string | null;
  user_agent?: string | null;
};

const CORS = {
  "content-type": "application/json; charset=utf-8",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type",
};

async function insertAccess(env: Env, payload: AccessPayload, receivedAtEpoch: number) {
  const { email, provider } = payload;
  const ip = payload.ip ?? null;
  const userAgent = payload.user_agent ?? null;

  return env.DB.prepare(
    `INSERT INTO access_logs (email, provider, ip, user_agent, ts)
     VALUES (?, ?, ?, ?, ?)`
  )
    .bind(email, provider, ip, userAgent, receivedAtEpoch)
    .run();
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);

    if (req.method === "GET" && url.pathname.endsWith("/health")) {
      return new Response(JSON.stringify({ status: "healthy" }), { status: 200, headers: CORS });
    }

    if (req.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS });
    }

    if (req.method !== "POST") {
      return new Response(JSON.stringify({ error: "method_not_allowed" }), {
        status: 405,
        headers: { ...CORS, Allow: "POST, OPTIONS" },
      });
    }

    const expectedToken = env.WEBHOOK_TOKEN || "";
    const token = url.searchParams.get("token") || "";
    if (!expectedToken || token !== expectedToken) {
      return new Response(JSON.stringify({ error: "unauthorized" }), { status: 401, headers: CORS });
    }

    try {
      if (!req.headers.get("content-type")?.includes("application/json")) {
        return new Response(JSON.stringify({ error: "content-type must be application/json" }), { status: 400, headers: CORS });
      }

      const body = (await req.json()) as Partial<AccessPayload> | null;
      if (!body || typeof body !== "object") {
        return new Response(JSON.stringify({ error: "invalid_json" }), { status: 400, headers: CORS });
      }

      const email = typeof body.email === "string" ? body.email.trim() : "";
      const provider = typeof body.provider === "string" ? body.provider.trim() : "";
      const ip = typeof body.ip === "string" ? body.ip.trim() : null;
      const user_agent = typeof body.user_agent === "string" ? body.user_agent : null;

      if (!email) return new Response(JSON.stringify({ error: "missing email" }), { status: 400, headers: CORS });
      if (!provider) return new Response(JSON.stringify({ error: "missing provider" }), { status: 400, headers: CORS });

      const receivedAt = Math.floor(Date.now() / 1000);
      await insertAccess(env, { email, provider, ip, user_agent }, receivedAt);

      return new Response(JSON.stringify({ recorded: true }), { status: 200, headers: CORS });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return new Response(JSON.stringify({ error: "internal_error", message }), { status: 500, headers: CORS });
    }
  },
};

