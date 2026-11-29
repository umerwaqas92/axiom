# Backend Plan — Axiom (Chatbase-parity agent platform)

Goal: serve every screen described in `chatbase.mdx` with a Go API, Postgres, Qdrant,
OpenRouter, Cloudflare R2/Email, and SMTP. Single deployable, modular inside.

---

## 0. Verified environment (2026-11-29)

Live checks run against the real accounts, not assumptions.

| Service | Status | Evidence |
|---|---|---|
| **OpenRouter** | ✅ working | key valid, no spend cap; $40.19 lifetime / $0.19 this month; free-model quota 1,000/day (≥$10 purchased); chat + embeddings both returned 200 |
| **Neon Postgres** | ✅ working | PostgreSQL **18.7**, `SELECT/INSERT/DROP` round-trip OK; `pgvector 0.8.7`, `pgcrypto`, `pg_trgm`, `uuid-ossp` available |
| **Brevo SMTP** | ❌ auth rejected | TCP + STARTTLS fine on 587/465/2525, but `AUTH` returns `535 5.7.8 Authentication failed` on all three — SMTP key invalid/revoked or login email ≠ Brevo account email |
| **Cloudflare R2** | ⏳ not yet provisioned | needs bucket + API token |
| **Qdrant** | ⏳ not yet provisioned | local Docker for dev, Cloud for prod |

**Postgres note:** the provided role is `neondb_owner`. That is correct for migrations, but the app must
connect with a *separate* role that has no `CREATE`/`DROP`/`ALTER` and no `DELETE` on `audit_logs`.



## 1. The UI we must serve (scope check)

~52 screens in 8 modules. Every one needs an API + a data model.

| Module | Screens | Backend module |
|---|---|---|
| Workspace | Agents list, Usage, Settings×7 (General, Members, Plans, Billing, API keys, Audit logs, AI tools) | `workspace`, `billing`, `auth` |
| Agent shell | Backstage, Playground | `agent`, `chat` |
| Build | Instructions, Data Sources, Suggestions, Actions, Widgets, Procedures, Voice, Missions, Guardrails | `agent`, `rag`, `actions`, `widgets` |
| Activity | Conversations, Leads, Collected data | `chat` |
| Analytics | Chats, Topics, Sentiment, Widgets | `analytics` |
| QA | Tests (+ runs) | `evals` |
| Audience | Contacts, Channels, Integrations, Outbound | `contacts`, `channels`, `integrations`, `outbound` |
| Support | Helpdesk inbox + 13 settings pages | `helpdesk` |

Non-negotiable cross-cutting needs visible in the UI:

- **Draft → Publish** with change count and version restore (top bar of every agent screen).
- **Credit metering** (`0 / 50`, per-agent caps, usage chart, per-agent breakdown).
- **Plan gating** (locked cards, upsell dialogs, action/procedure caps).
- **Roles** (Owner / Member / Support Associate / Viewer) enforced server-side.
- **Streaming** chat in Playground and the widget.
- **Citations** ("which sources were checked") and **action traces** in transcripts.

---

## 2. Stack — recommended

Existing choices kept: Go, Postgres, OpenRouter, Qdrant, SMTP, Cloudflare.

| Layer | Choice | Why | Alternative |
|---|---|---|---|
| HTTP | **chi v5 + huma v2** | huma generates OpenAPI 3.1 + validates request/response from Go structs; no hand-written spec | gin/echo + oapi-codegen |
| DB driver | **pgx/v5 + sqlc** | compile-time-checked SQL, no ORM magic | ent, GORM |
| Migrations | **goose** | plain SQL files, embeddable in the binary | atlas, golang-migrate |
| Jobs / queue | **River** | Postgres-backed, transactional enqueue (ingest job commits with the source row), no Redis needed | Asynq + Redis |
| Cache / rate limit | **Redis (v2 only)** | rate limits, SSE fan-out across instances | in-proc (v1 single node) |
| Auth | **self-hosted sessions**: argon2id + httpOnly cookie + TOTP (pquerna/otp) | matches doc §17 (password, Google, 2FA, recovery codes); no per-seat SaaS cost | Clerk / WorkOS (needed for SAML SSO + SCIM on Enterprise) |
| Billing | **Stripe** subscriptions + metered credit packs | plan matrix + add-ons + auto-recharge in the UI | Paddle |
| Embeddings | **OpenRouter `/api/v1/embeddings`** — `baai/bge-m3` (1024d, multilingual) in prod, `nvidia/nemotron-3.5-embed-1b:free` (2048d) in dev | one provider, one key, one bill; free tier works but can be retired | Cohere embed-5, Gemini embedding, self-host bge-m3 |
| Vector DB | **Qdrant**, one collection, filter by `agent_id` | single collection + payload index scales better than 1 collection per agent | collection-per-tenant (only if hard isolation demanded) |
| Rerank / hybrid | v1 dense-only; **v2 Qdrant hybrid (dense + sparse) + rerank** | ship faster, add quality later | Cohere Rerank 3 |
| Crawler | **in-house Go crawler** — `net/http` + `goquery` + `go-readability` | no vendor, no Chrome. Help centers are server-rendered and expose `sitemap.xml` | Firecrawl, colly, chromedp (only if a source needs JS) |
| Parsing | `pdfcpu`/`ledongthuc/pdf`, `go-docx`, HTML → readability | enough for the doc's file types (20 MB cap) | unstructured.io service |
| Media | **Cloudflare R2** (S3 API) + presigned PUT, Cloudflare Images for thumbs | direct browser upload, no bytes through Go | S3/MinIO |
| Outbound email | **Postmark / SES** over SMTP | deliverability + DKIM/SPF setup the UI promises | Mailgun |
| Inbound email | **Cloudflare Email Routing → Email Worker → signed webhook** | agent "owns an address and reads whole threads" needs inbound parsing; SMTP alone cannot do this | Postmark inbound, Mailgun routes |
| Observability | Sentry + OpenTelemetry → Grafana Cloud; **Langfuse** (self-host) for LLM traces | need per-conversation token/cost tracing | OpenRouter activity only |
| Deploy | Docker Compose dev; prod = Fly.io/Hetzner + Caddy, Cloudflare in front; managed Postgres (Neon/Supabase), Qdrant Cloud | minimal ops | Kubernetes later |

**IDs:** UUIDv7 everywhere (time-sortable, index-friendly).
**Money/credits:** integer minor units / integer credits. Never floats.

---

## 3. Shape of the service

One Go binary, three run modes sharing the same modules:

```
cmd/api      → HTTP + SSE
cmd/worker   → River jobs (ingest, embed, campaigns, webhooks, emails)
cmd/migrate  → goose
```

```
internal/
  app/          router, middleware, config
  auth/         sessions, 2fa, api keys, sso hooks
  workspace/    workspace, members, roles, invites
  agent/        agent, instructions, versions, publish
  rag/          sources, crawl, parse, chunk, embed, retrieve, suggestions
  actions/      registry, per-action executors, channel gating
  widgets/      definitions, states, functions
  chat/         conversations, messages, stream, tool loop, credits
  helpdesk/     tickets, messages, views, macros, csat, triggers
  contacts/     contacts, attributes, import, identity
  channels/     channel configs, embed keys, domain allowlist
  integrations/ oauth connections, encrypted credentials
  outbound/     campaigns, templates, audiences
  missions/     missions, runs, signals, approvals
  analytics/    rollups, topics, sentiment
  evals/        tests, runs, judging
  billing/      plans, subscription, credit ledger
  media/        R2 presign, upload records
  mail/         outbound templates, inbound webhook
  webhooks/     outbound deliveries, HMAC signing
```

Rule: modules talk through interfaces, not each other's tables.

---

## 4. Postgres schema (core)

```sql
-- tenancy & access
workspaces(id, name, slug, plan, created_at)
users(id, email, password_hash, totp_secret, totp_enabled, created_at)
members(workspace_id, user_id, role, invited_at, accepted_at)   -- role: owner|member|support|viewer
sessions(id, user_id, token_hash, ip, user_agent, expires_at)
api_keys(id, workspace_id, name, prefix, token_hash, last_used_at, revoked_at)
audit_logs(id, workspace_id, actor_id, action, target, meta, created_at)

-- agents + versioning
agents(id, workspace_id, name, role, status, model, temperature, created_at)
agent_versions(id, agent_id, version, config jsonb, created_by, published_at)
agents.published_version_id -> agent_versions.id   -- draft = latest unpublished edits
agent_changes(id, agent_id, area, diff jsonb, created_at)   -- drives "1 change" badge
channel_configs(id, agent_id, channel, enabled, config jsonb)

-- knowledge
sources(id, agent_id, kind, name, url, bytes, status, config jsonb, last_synced_at)
source_documents(id, source_id, url, title, checksum, tokens, meta jsonb)
chunks(id, agent_id, source_id, document_id, ord, content, tokens, qdrant_point_id)
suggestions(id, agent_id, kind, severity, title, body, source_ids uuid[], status)

-- capability
actions(id, agent_id, type, name, description, when_to_use, config jsonb, channels text[], enabled)
procedures(id, agent_id, name, description, status, steps jsonb, runs int)
widgets(id, agent_id, name, definition jsonb, code, states jsonb, functions jsonb)
guardrails(agent_id, rate_limit jsonb, spam jsonb, blocklists jsonb)
voice_config(agent_id, mode, model, transcriber jsonb, messages jsonb, limits jsonb)

-- conversations
conversations(id, agent_id, contact_id, channel, status, resolution, sentiment, started_at, ended_at)
messages(id, conversation_id, role, content, sources jsonb, action_calls jsonb, tokens_in, tokens_out, model, created_at)
leads(id, agent_id, conversation_id, email, fields jsonb, created_at)
collected_data(id, agent_id, conversation_id, action_id, values jsonb, created_at)
feedback(id, message_id, value, comment)

-- people
contacts(id, agent_id, external_id, name, email, phone, attributes jsonb, created_at)  -- unique(agent_id, external_id)
contact_attributes(agent_id, key, type)

-- support
tickets(id, agent_id, number, subject, requester_contact_id, status, priority, assignee_id, team_id, fields jsonb, created_at, solved_at)
ticket_messages(id, ticket_id, author_type, author_id, body, internal, created_at)
ticket_tags(ticket_id, tag_id)
csat_responses(id, ticket_id, score, comment, created_at)
helpdesk_settings(agent_id, key, value jsonb)   -- the 13 pages
macros(id, agent_id, name, body)
triggers(id, agent_id, position, conditions jsonb, actions jsonb)

-- platform
integrations(id, workspace_id, agent_id, provider, credentials_enc bytea, scopes, status)
webhooks(id, agent_id, url, events text[], secret, enabled)
tests(id, agent_id, name, scenario, criterion, expected_actions, runs, max_turns)
test_runs(id, test_id, version_id, transcript jsonb, grade, passed, action_trace jsonb)
campaigns(id, agent_id, name, template, audience jsonb, status, stats jsonb)
missions(id, agent_id, goal, outcomes jsonb, strategy, guardrails jsonb, status)
mission_runs(id, mission_id, contact_id, state, approvals jsonb, outcome)
plans(code, price_monthly, credits, actions_cap, procedures_cap, ...)
subscriptions(workspace_id, plan, cycle, stripe_id, status, period_end)
credit_ledger(id, workspace_id, agent_id, conversation_id, kind, amount, model, tokens, cost_usd, created_at)
usage_alerts(workspace_id, threshold_pct, recipients text[])
uploads(id, workspace_id, r2_key, mime, bytes, sha256, status)
```

Indexes that matter: `messages(conversation_id, created_at)`, `conversations(agent_id, started_at desc)`,
`contacts(agent_id, external_id) unique`, `credit_ledger(workspace_id, created_at)` (partition monthly once big),
partial index on `sources(status)` for the worker.

---

## 5. Qdrant layout

```
collection: chunks            size=<model dim>, distance=cosine
  payload: { agent_id, source_id, document_id, chunk_id, url, title, text, tokens, lang }
  indexes: agent_id (keyword), source_id (keyword), document_id (keyword)
```

Dimension is **locked per collection** — it must equal the embedding model's output.
Verified live on 2026-11-29 against the real key:

| Model | Dim | Price / 1M tokens | Notes |
|---|---|---|---|
| `baai/bge-m3` | 1024 | $0.01 | **recommended default** — multilingual, cheap, small vectors |
| `qwen/qwen3-embedding-8b` | 4096 | $0.01 | best quality, 40k ctx, 4x storage |
| `openai/text-embedding-3-small` | 1536 | $0.02 | safe English-first baseline |
| `nvidia/nemotron-3.5-embed-1b:free` | 2048 | free | 32k ctx, 20 req/min, 1,000 req/day |
| ~~`nvidia/nemotron-3-embed-1b:free`~~ | 2048 | — | **410 Gone — EOL 2026-11-23** |

**Lesson from that dead model:** free models get retired without notice. If the model id is hardcoded,
ingestion breaks silently. Therefore:

- model + dim live in a `rag_config` row, not in code;
- a startup probe embeds `"healthcheck"` and fails `/readyz` if the model returns non-200;
- a `source.embed` job hitting 410/404 marks the source `paused` with a visible reason in the UI;
- paid model is the configured fallback when the free tier 429s.


Changing model = new collection + re-embed. Store `embedding_model` + `dim` in a `rag_config` row and
refuse to query a collection whose dim does not match.

**⚠ Free-tier math (verified):** `:free` models are capped at **20 requests/min**, and **50 requests/day**
until the account has ever purchased ≥10 credits, then **1,000/day**. That is per account, not per key.
At 96 chunks per batch that is ~4,800 chunks/day on the low tier — fine for a demo, not for onboarding
customers. One-time $10 unlocks 1,000/day; paid `text-embedding-3-small` costs ~$0.20 to embed a full
40 MB knowledge base, so **paid embeddings are cheaper than the engineering time spent working around limits**.

- Always filter `agent_id` — that is the tenant boundary. Never trust payload without it.
- Search: `top_k=8` then `score_threshold`, optional MMR for diversity.
- Delete points by `source_id` filter on resync/delete — keeps Postgres and Qdrant in sync.
- Re-embedding on model change = new collection + blue/green swap (`chunks_v2`), point to it in config.

---

## 6. Ingestion pipeline

```
sources row (status=pending)
  → river job: crawl | parse | chunk | embed | upsert | status=synced
```

1. **Discover** — fetch `/sitemap.xml` first; if absent, fetch the page and follow same-origin links
   (`goquery`), max depth 3, max 500 pages, skip `nofollow`, respect `robots.txt`.
   Politeness: 2 concurrent per host, 250 ms gap, `ETag`/`If-Modified-Since` on resync.
   A page that extracts < 200 words is flagged `needs_js` rather than retried forever.
2. **Parse** — markdown from HTML; text from PDF/DOCX/TXT; Q&A pairs stored as single chunks.
3. **Chunk** — ~800 tokens, 15% overlap, keep headings in the text; skip < 40 tokens.
4. **Embed** — batched 96 at a time, retry with backoff, record cost.
5. **Upsert** — delete-then-insert per document (idempotent).
6. **Resync** — River periodic job; only re-embed documents whose checksum changed.
7. **Suggestions** — nightly job: embed recent unanswered questions, cluster, flag low-score retrievals and contradicting sources.

Storage metering: sum `sources.bytes` (or parsed tokens) vs `plans.storage_bytes`.

---

## 7. Chat runtime

```
POST /v1/agents/{id}/conversations/{cid}/messages  (SSE)
  1. resolve channel config + published version
  2. embed query → Qdrant top-k → optional rerank
  3. build prompt: instructions + guardrails + retrieved chunks + contact hidden context
  4. OpenRouter stream, model from version config, tools = enabled actions ∩ channel
  5. tool loop: execute action → append tool result → continue (max 5 hops)
  6. stream deltas as SSE events: token | sources | action | widget | done
  7. on done: persist message + sources + action_calls + tokens, write credit_ledger
```

Credits: `1` per assistant response, `0` for greeting/initial messages, voice ≈ 6/min.
Deduct atomically:

```sql
INSERT INTO credit_ledger (...) VALUES (...);
-- then check allowance in the same tx; rollback if over cap
```

Guardrails run before the model: rate limit (messages/N seconds), spam check at turns 2/4/8/16, country block.

**Action registry** is the key abstraction — every catalog card in the UI maps to one Go type:

```go
type Action interface {
    Type() string                                   // "shopify.lookup_order"
    Schema() json.JSONSchema                        // params, validated before exec
    Channels() []Channel                            // gating shown in channel Actions tab
    Execute(ctx, env *Env, in json.RawMessage) (*Result, error)
}
```

`Result` can carry `Widget`, `Sources`, `Handoff`, `Lead`, `CollectedData` — this is how the UI's
widgets/leads/collected-data screens get populated without special cases.

---

## 8. Draft / publish

- Every Build screen writes to a **draft** (rows flagged `is_draft` or a `draft_version` row).
- Header **Publish** = snapshot the whole agent config into `agent_versions.config` jsonb, set
  `agents.published_version_id`, emit an audit log, clear `agent_changes`.
- **Restore** = copy an old version's jsonb back into draft.
- Chat/tests read `published_version_id` only — exactly what the doc says ("tests run against the published agent").
- Immediate (non-draft) settings per doc §20: sources, channel connections, channel on/off, security, images.

---

## 9. API surface (representative, `/api/v1`)

| UI screen | Endpoints |
|---|---|
| Agents list | `GET/POST /workspaces/{w}/agents`, `PATCH /agents/{id}`, `POST /agents/{id}/duplicate` |
| Usage | `GET /workspaces/{w}/usage?from&to`, `GET /workspaces/{w}/usage/agents` |
| Members | `GET/POST/PATCH/DELETE /workspaces/{w}/members`, `POST /invites`, `GET /invites/{token}` |
| Billing | `GET /plans`, `GET/POST /subscription`, `GET /invoices`, `POST /billing/portal` |
| API keys | `GET/POST/DELETE /workspaces/{w}/api-keys`, CLI sessions |
| Instructions | `GET/PUT /agents/{id}/instructions`, `GET /versions`, `POST /publish`, `POST /versions/{v}/restore`, `POST /compare` |
| Data sources | `GET/POST /agents/{id}/sources`, `POST /sources/{id}/resync`, `DELETE`, `GET /sources/{id}/preview`, `POST /uploads/presign` |
| Suggestions | `GET /agents/{id}/suggestions`, `POST /{id}/dismiss` |
| Actions | `GET /actions/catalog`, `GET/POST/PATCH /agents/{id}/actions` |
| Procedures | CRUD + `GET /procedure-templates` |
| Widgets | CRUD + `POST /widgets/{id}/preview` |
| Voice / Guardrails | `GET/PUT` single-doc config |
| Playground | `POST /agents/{id}/playground/messages` (SSE, no credit charge) |
| Conversations | `GET /conversations?filters`, `GET /conversations/{id}` (+messages), `POST /{id}/takeover`, `POST /{id}/end`, `POST /messages/{id}/feedback` |
| Leads / Collected data | `GET /agents/{id}/leads`, `GET /agents/{id}/collected-data` |
| Analytics | `GET /agents/{id}/analytics/chats`, `/topics`, `/sentiment`, `/widgets` |
| Tests | CRUD + `POST /tests/{id}/run`, `GET /test-runs/{id}` |
| Contacts | CRUD, `POST /contacts/import`, `GET/POST /contact-attributes`, `POST /identify` (JWT) |
| Channels | `GET/PATCH /agents/{id}/channels/{channel}`, `POST /channels/{c}/deploy-key`, `GET /embed-snippet` |
| Integrations | `GET /integrations`, `POST /integrations/{provider}/connect`, OAuth callback, `DELETE` |
| Outbound | `GET/POST /campaigns`, `POST /{id}/send`, `GET /{id}/stats` |
| Helpdesk | `GET /tickets?view=`, `PATCH /tickets/{id}`, messages, merge, child, tags, macros, views, `GET/PUT /helpdesk/settings/{page}`, `GET /csat` |
| Settings | CRUD per page (`/settings/general`, `/emails`, `/custom-fields`, `/custom-domains`, `/webhooks`, `/notifications`) |
| Public | `POST /chat/{embedKey}/messages` (SSE), `POST /chat/{embedKey}/identify`, `GET /help/{agentSlug}` |

Conventions: cursor pagination, `?from&to` for analytics, RFC 9457 problem+json errors,
`Idempotency-Key` on POSTs that cost credits.

---

## 10. Auth, tenancy, permissions

- Session cookie (httpOnly, `SameSite=Lax`, 30d sliding) — dashboard.
- API key (`sk_live_…`, hashed) — REST + CLI.
- Embed key (public, per channel) + signed JWT for identity verification (doc §11.4).
- Every query takes `workspace_id`; middleware resolves membership + role once, modules never re-check.
- Permission middleware per route group, mirroring the doc §16.3 matrix. Deny by default.
- Integration credentials: AES-256-GCM, key from KMS/env, never returned by the API.

---

## 11. Billing & credits

- Stripe products = plans; metered add-ons = extra agents / storage; price IDs in config, not DB-only.
- Webhooks (`checkout.completed`, `invoice.paid`, `subscription.updated`) are the source of truth.
- Credit ledger is append-only; balance = `SUM(amount)`. Monthly reset = a `plan_grant` row.
- Auto-recharge: when balance < threshold, create a one-off invoice.
- Per-agent monthly cap enforced in the chat path before the model call.
- Usage alert emails: worker scans thresholds hourly.

---

## 12. Email

**Outbound:** Postmark/SES SMTP. Templates in `mail/` (invites, usage alerts, CSAT, daily digests,
inbound-reply notifications). DKIM/SPF/DMARC set up per custom domain (`custom_domains` table).

**Inbound:** Cloudflare Email Worker on `agent-{id}@{domain}` → POST `/hooks/email/inbound`
(HMAC + size limit) → parse MIME (go-message) → strip quoted history → attach files to R2 →
append to existing conversation by thread-id, else open new one → optionally create a ticket.

This is the only way to deliver the doc's "agent owns an address, reads whole threads and attachments".

---

## 13. Media (Cloudflare)

- `POST /uploads/presign` → R2 presigned PUT (max size per plan, content-type allowlist).
- Client uploads directly; then `POST /uploads/complete` verifies head object + sha256 → row in `uploads`.
- Serve via signed GET URLs or a Cloudflare Worker on a custom domain.
- Images (logos, avatars, widget assets) → Cloudflare Images variants.
- Optional virus scan job (ClamAV container) for contact-facing uploads.

---

## 14. Background jobs (River)

`source.crawl`, `source.parse`, `source.embed`, `source.resync`, `qdrant.delete`,
`conversation.summarize`, `conversation.sentiment`, `suggestions.scan`, `test.run`,
`campaign.send`, `campaign.tick`, `mission.tick`, `helpdesk.automation.tick`,
`webhook.deliver` (HMAC + retries with jitter), `mail.send`, `usage.alert.scan`,
`analytics.rollup` (hourly → daily), `credit.grant.monthly`.

All idempotent, all keyed by a natural unique constraint so retries are safe.

---

## 15. Build phases

| Phase | Weeks | Ships | UI unblocked |
|---|---|---|---|
| 0 — Foundations + hardening | 3 | repo, config, goose, pgx+sqlc, huma/OpenAPI, sessions+2FA+CSRF, RBAC middleware, rate limits, SSRF guards, idempotency, R2 presign, audit log, health/OTel | Shell, Agents, Workspace settings (General/Members) |
| 1 — Build surface | 3 | agent versions + publish, sources + ingest pipeline, Qdrant, actions registry + catalog, procedures, widgets/voice/guardrails config | Instructions, Sources, Suggestions, Actions, Procedures, Widgets, Voice, Guardrails |
| 2 — Chat + Playground | 3 | conversations, SSE stream, RAG retrieve, tool loop, credits, feedback, citations | Playground, chat widget, Conversations |
| 3 — Insight | 2 | analytics rollups, topics, sentiment, leads, collected data, tests + judge | Analytics×4, Leads, Collected data, Tests |
| 4 — Deploy | 2 | channels, embed keys, domain allowlist, identity JWT, help page, inbound/outbound email | Channels, Deploy drawer, Email channel |
| 5 — Support | 3 | tickets, inbox views, assignment, macros, triggers/automations, CSAT, 13 settings pages | Helpdesk |
| 6 — Commercial | 2 | Stripe, credit ledger, usage alerts, invoices, API keys, AI tools page | Usage, Plans, Billing, API keys |
| 7 — Growth | later | contacts import, outbound campaigns, missions, backstage, evals expansion, WhatsApp, voice | Outbound, Missions, Backstage |

Total to a demo-complete product: ~18 weeks solo, less with parallel work on phases 3–6.

---

## 16. Must-have backend concerns

These are not features — they are the things that decide whether the product survives real traffic.
Each has a default so Phase 0 can implement it before any screen is wired.

### 16.1 Authentication

| Concern | Default |
|---|---|
| Passwords | argon2id (64 MB, t=3, p=4), min 10 chars, reject top-10k common passwords |
| Sessions | 256-bit random token, store **SHA-256 only**, httpOnly + `Secure` + `SameSite=Lax`, 30d absolute / 7d idle |
| CSRF | double-submit token on all cookie-authenticated mutations |
| 2FA | TOTP (30s, ±1 step), 8 hashed recovery codes, store `last_used_step` to block replay |
| Login throttling | 5/min per IP, 10/hour per email, exponential backoff, captcha after 5 failures |
| Session control | device list, revoke one, revoke all, force logout on password change |
| API keys | `sk_live_<prefix>_<secret>`, store hash + prefix, scopes, `last_used_at`, instant revoke |
| Embed key | public but bound to `agent_id + channel`, validated against **Origin/Referer allowlist** server-side |
| Identity JWT | HS256 per-agent secret, `exp ≤ 1h`, verify `iss/aud/exp`, `user_id` must match `contacts.external_id` |
| OAuth (integrations) | PKCE + `state` cookie, tokens AES-GCM encrypted, refresh with jitter |
| SSO | SAML 2.0 / SCIM on Enterprise only (WorkOS or crewjam/saml) |

### 16.2 Authorization & tenancy

- RBAC matrix from doc §16.3 as middleware per route group; **deny by default**.
- Every tenant table carries `workspace_id`; every sqlc query filters it. Add a CI check that
  fails when a query against a tenant table omits `workspace_id` — this is how tenant leaks happen.
- `agent_id` is validated to belong to the caller's workspace on every agent-scoped route.
- Seat limits enforced on invite, not on login (doc §16.4).
- Qdrant searches always pass `agent_id`; never trust a client-supplied filter.

### 16.3 Rate limiting — six layers

| Layer | Key | Default |
|---|---|---|
| Edge | IP | Cloudflare WAF + DDoS (free) |
| Global | IP | 120 req/min burst |
| Auth | IP / email | 5/min, 10/hour per email |
| Public chat | conversation | 10 msg/min |
| Public chat | contact | 60 msg/hour |
| Public chat | embed key | 300 req/min |
| Public chat | IP | 120 req/hour |
| Workspace | plan | message credits, hard stop at cap |
| LLM | agent | 4 concurrent requests, queue depth 50, HTTP 429 with `Retry-After` |
| Embeddings | account | 20/min if on `:free` (provider limit), token bucket + backoff |
| Outbound | global | 10 concurrent webhooks, 10 emails/sec |

Token bucket in Redis (or in-memory for single node). **Fail closed on paid paths, fail open on reads.**
Return `Retry-After` and `X-RateLimit-*`; the UI needs them to render honest errors.

### 16.4 Input validation & abuse

- Strict schema validation (huma), `DisallowUnknownFields`, body cap 1 MB (10 MB for imports), JSON depth limit.
- Message length cap (e.g. 8k chars), attachment count/size caps, MIME sniffing (never trust `Content-Type`).
- Sanitize model markdown output with bluemonday before rendering; escape all citations.
- **Prompt injection**: retrieved chunks and tool results are untrusted data — wrap in delimiters, never
  let them change tool permissions. Tools are allowlisted per channel and per published version.
- **Tool-loop abuse**: hard cap 5 hops, detect repeated identical calls, cap total tokens per turn.
- Credit abuse: `Idempotency-Key` required on message POSTs, per-conversation credit ceiling,
  anomaly alert when one contact burns > N credits/hour.

### 16.5 SSRF & outbound safety

Crawler and "Call API" actions are the two places an attacker can make the server fetch arbitrary URLs.

- Resolve DNS first, reject private / loopback / link-local / CGNAT / `169.254.169.254`.
- Re-check the resolved IP **after every redirect** (max 3), block `file://`, `gopher://`, etc.
- 10s timeout, 5 MB response cap, no cookies forwarded.
- Webhook delivery: same IP checks + HMAC-SHA256 signature + retry with jitter + dead-letter after 8 tries.
- Inbound email webhook: HMAC + timestamp window + size cap.

### 16.6 Secrets & crypto

- Infra secrets from env/secret manager only; never in the DB or the repo.
- Integration credentials: AES-256-GCM envelope encryption, data key from KMS/`age`, never returned by the API.
- Redact `Authorization`, `Set-Cookie`, API keys, and contact PII from logs and traces.
- HSTS, secure cookies, tight CORS (exact origins from the channel allowlist — not `*`).

### 16.7 Data protection

- **Export** and **hard delete** for workspace, contact, and conversation (GDPR).
- Retention job: conversations per plan window; HIPAA mode = zero retention (no message bodies stored).
- Backups: daily snapshot + PITR; a documented restore drill each quarter.
- `audit_logs` append-only (no `UPDATE`/`DELETE` grants for the app role).
- Soft delete (`deleted_at`) everywhere the UI has a "delete" that must be reversible; hard delete is a job.

### 16.8 Reliability

- Every outbound call has a context deadline; no unbounded `http.DefaultClient` without timeout.
- Circuit breaker + retry budget around OpenRouter and Qdrant.
- SSE: heartbeat every 15s, `Last-Event-ID` resume, client reconnect with backoff.
- Graceful shutdown: stop accepting, drain in-flight, then exit.
- Migrations are expand/contract so old and new binaries can run during deploy.
- `/healthz` (liveness) and `/readyz` (Postgres + Qdrant + River) split — never point a load balancer at liveness.

### 16.9 Observability

- `slog` JSON logs with `request_id`, `workspace_id`, `agent_id`, `conversation_id`.
- OTel traces spanning chat → retrieve → LLM → tool → persist; one trace per conversation turn.
- Metrics: p95 latency, 5xx rate, tokens in/out, cost, queue depth, ingest lag, Qdrant latency.
- Alerts: 5xx > 1%, queue backlog > 100, provider 429 spikes, credit burn anomaly, ingest stuck > 15 min.
- Langfuse for prompt/response inspection per conversation.

### 16.10 Cost control

- `max_tokens` on every call; context budget per turn (e.g. 8k retrieved + 2k history).
- Cheap default model per plan; expensive models gated by plan, exactly like doc §11.2.
- Embedding cache keyed by content hash — resync must not re-embed unchanged pages.
- Track real spend from OpenRouter's `usage.cost`; reconcile against the credit ledger nightly.
- Poll `GET /api/v1/key` hourly; alert when `effective_budget.remaining_usd` drops below 20%.

### 16.11 Testing & CI

- `go test` + testcontainers for Postgres/Qdrant; contract tests generated from the OpenAPI spec.
- Golden-file tests for retrieval quality (fixed corpus → expected top-3) so chunking changes are measurable.
- Load test the chat path (SSE, 100 concurrent) before launch.
- `gosec`, `govulncheck`, `golangci-lint`, dependency scanning in CI.

---

## 17. Decisions

**Decided:**

1. **Auth** — self-hosted, custom built. Sessions + argon2id + TOTP + API keys. No Clerk, no WorkOS.
   SAML SSO stays a later add-on via `crewjam/saml` when an Enterprise client actually needs it.
2. **Crawler** — in-house Go crawler, no Firecrawl, no headless Chrome.

**Open:**

3. **Embeddings**: `baai/bge-m3` (1024d, multilingual, $0.01/1M) for both dev and prod, or free
   `nemotron-3.5-embed-1b` (2048d, 20 req/min, 1,000 req/day) in dev with bge-m3 in prod?
4. **Postgres**: Neon is already provisioned and tested — confirm we use it as the only database.
5. **Scope for v1**: everything above, or skip Missions/Voice/Outbound/Backstage until the core loop is solid?
