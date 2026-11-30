# Axiom

An AI customer-experience platform: a marketing site, auth screens, onboarding, and a full agent dashboard.

- **Landing + auth**: original, hand-built design (Next.js, Tailwind). Brand, customers and metrics are placeholders.
- **Dashboard**: shadcn/ui exclusively, themed with Axiom tokens. See the Dashboard UI Rule in `AGENTS.md`.
- **API**: Go HTTP service with PostgreSQL migrations and cookie-based auth.

## Onboarding walkthrough

Screenshots and a 64-second video of the Chatbase-style agent setup flow:

[![Onboarding walkthrough](docs/onboarding/01-referral.png)](docs/onboarding/onboarding-walkthrough.mp4)

See [`docs/onboarding/`](docs/onboarding/README.md) for every step, the test chat, and the mobile layout.

## Feature gallery

Screenshots and a 73-second dashboard tour of every major product surface:

[![Dashboard](docs/features/dashboard.png)](docs/features/dashboard-tour.mp4)

See [`docs/features/`](docs/features/README.md) for agents, instructions, sources, playground, conversations, analytics, tests, channels, automation, and workspace settings.

## Structure

```
web/    Next.js 15 App Router frontend (React 19, TypeScript, Tailwind)
api/    Go API (cmd/api, cmd/migrate, internal/{auth,agents,...}, migrations)
docs/   Backend plan, design notes, and onboarding visuals
```

## Run locally

### API

```bash
cd api
cp .env.example .env.local   # configure PostgreSQL
make migrate
make dev                     # http://localhost:8080
```

### Web

```bash
cd web
npm ci
npm run dev                  # http://localhost:3000
```

`/api/*` requests are proxied to the Go API; set `API_INTERNAL_URL` if it runs elsewhere.

## Verify

```bash
cd api && make test      # Go tests
cd web && npm run build  # production build
```

## Conventions

- Dashboard UI must use `web/components/ui/` (shadcn) only — no hand-rolled buttons, inputs, selects, tables or modals. Details in `AGENTS.md`.
- Database objects are prefixed `axiom_` because the database is shared.
- Credentials stay in local env files; `.env.local` is gitignored.
