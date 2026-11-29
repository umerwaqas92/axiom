# Axiom API

Go backend for the Axiom dashboard. Phase 0: foundations + auth hardening.

Design doc: [`../docs/backend-plan.md`](../docs/backend-plan.md).

## Stack

| Concern | Choice |
|---|---|
| Router | chi v5 |
| API layer | huma v2 — OpenAPI 3.1 generated from Go structs |
| DB | Postgres (Neon) via pgx v5 pool |
| Migrations | goose |
| Passwords | argon2id (`x/crypto`) |
| Sessions | opaque 256-bit token, SHA-256 at rest, httpOnly cookie |
| Logging | `log/slog` JSON |

## Run

```bash
cp .env.example .env.local   # then fill it in
make migrate                 # uses DIRECT_DATABASE_URL
make dev                     # http://localhost:8080
```

OpenAPI UI: <http://localhost:8080/docs> · spec: `/openapi.json`

## Endpoints (Phase 0)

| Method | Path | Notes |
|---|---|---|
| GET | `/healthz` | liveness, no DB |
| GET | `/readyz` | liveness + Postgres ping |
| POST | `/v1/auth/signup` | creates user + workspace + owner membership + session |
| POST | `/v1/auth/login` | issues session cookie |
| POST | `/v1/auth/logout` | revokes the session, clears the cookie |
| GET | `/v1/auth/me` | current user + workspaces |

## What is already enforced

- **Passwords** — argon2id, 64 MB / t=3 / p=4, PHC string, 10-char minimum.
- **Sessions** — token never stored in plaintext; revoked sessions fail immediately;
  expiry checked in SQL (`expires_at > now()`), `last_seen_at` refreshed on use.
- **Cookies** — httpOnly, SameSite=Lax, `Secure` unless `INSECURE_COOKIES=1`.
- **CSRF** — SameSite=Lax plus an `Origin` allowlist on every mutating request.
  Cross-site POSTs are rejected with 403.
- **Rate limiting** — token bucket per IP. 1 req/s burst 5 on login/signup/forgot/reset;
  20 req/s burst 40 everywhere else. 429 carries `Retry-After`.
- **Tenancy** — every row is scoped by `workspace_id`; `/v1/auth/me` only returns the
  caller's memberships.
- **Validation** — request schemas enforced by huma before the handler runs (422 on bad input).
- **Audit** — signup and login write to `audit_logs`.

## Database

Everything lives in the shared **`neondb`** database, so **every object is prefixed `axiom_`**:

`axiom_users`, `axiom_workspaces`, `axiom_members`, `axiom_sessions`, `axiom_invites`,
`axiom_api_keys`, `axiom_agents`, `axiom_credit_ledger`, `axiom_audit_logs`,
plus goose bookkeeping in `axiom_goose_db_version`.

Never create an unprefixed table there — the same database holds another application.

Two connection strings:

- `DATABASE_URL` — pooler, used by the API. The client switches to unnamed statement
  execution because Neon's PgBouncer runs in transaction mode.
- `DIRECT_DATABASE_URL` — direct endpoint, used by goose only.

## Next

1. TOTP + recovery codes, email verification, password reset over SMTP.
2. Members/invites endpoints + RBAC middleware.
3. Agents CRUD with draft/publish versioning.
4. Sources + ingest pipeline (in-house crawler → chunk → OpenRouter embeddings → Qdrant).
