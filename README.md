**Devpush Denied Webhook (Cloudflare Worker)**

- Accepts POST JSON payloads with `email`, `provider`, `ip`, and `user_agent`.
- Records payloads into a Cloudflare D1 DB with a server-side timestamp `ts` (epoch seconds).

**Endpoints**

- `POST /` — Accepts the payload and writes one row to `access_logs`.
- `GET /health` — Simple health check.

**Payload**

```
{
  "email": "user@example.com",
  "provider": "github",
  "ip": "203.0.113.10",
  "user_agent": "Mozilla/5.0 ..."
}
```

`ts` is added by the Worker at receipt time.

**Setup**

- Install deps: `pnpm install`
- Create D1 database: `pnpm d1:create`
  - Copy the resulting `database_id` into `wrangler.toml` replacing `REPLACE_WITH_DB_ID`.
- Apply migrations locally: `pnpm migrate:local`

**Develop**

- Run locally: `pnpm dev`
  - POST to `http://127.0.0.1:8787/` with the payload above.

**Deploy**

- Apply migrations to remote: `pnpm migrate`
- Deploy the Worker: `pnpm deploy`

**Notes**

- CORS: `*` allowed for `POST` and `OPTIONS` with `content-type` header.
- The server ignores any client-provided timestamp and records `ts` from the Worker.

