# Repository Guidelines

## Project Structure

- `web/` contains the Axiom frontend, built with Next.js App Router, React, TypeScript, and Tailwind CSS. Routes live in `web/app/`, including the `(dashboard)` route group. Shared components live in `web/components/`, and API, auth, and mock data helpers live in `web/lib/`. Global styles and visual tokens are in `web/app/globals.css`. Icons live alongside components.
- `api/` contains the Go HTTP API. Entrypoints live in `api/cmd/api/` and `api/cmd/migrate/`. Feature packages such as `auth` and `agents` live in `api/internal/`. Numbered SQL migrations live in `api/migrations/`. See `docs/backend-plan.md` for backend design context.

## Build and Development

- In `api/`, copy `.env.example` to `.env.local` and configure PostgreSQL. Run `make migrate` to apply migrations to your development database, then `make dev` to start the API on port 8080. Use `make build` to produce `api/bin/api`.
- In `web/`, run `npm ci` to install locked dependencies and `npm run dev` to serve the frontend on port 3000. Use `npm run build` for a production build and `npm start` to serve it. Browser requests to `/api/` are proxied to the Go API. Set `API_INTERNAL_URL` if it runs elsewhere.

## Coding Style

Use `make fmt` in `api/` to apply `gofmt`. In TypeScript and TSX, follow the surrounding two-space indentation, use kebab-case component filenames, and use PascalCase React component names. Reuse existing UI primitives and Tailwind tokens. Prefix new database objects with `axiom_` because the database is shared. Keep credentials in local environment files.

## Dashboard UI Rule

The dashboard uses shadcn/ui exclusively. This is a hard rule, not a preference.

- Every interactive or structural element in `web/app/(dashboard)/` and `web/components/dashboard/` must come from `web/components/ui/` (shadcn): `Button`, `Input`, `Textarea`, `Label`, `Select`, `Checkbox`, `Switch`, `Tabs`, `Dialog`, `DropdownMenu`, `Sheet`, `Table`, `Progress`, `Avatar`, `Separator`, `Card`, `Badge`, …
- Never hand-roll raw `<button>`, `<input>`, `<select>`, `<textarea>`, `<label>`, `<table>`/`<tr>`/`<td>`, or custom modal/dropdown/tab/switch markup in the dashboard. If a shadcn component is missing, add it with `npx shadcn@latest add <name>`.
- Composed presentational helpers (`Card`, `Badge`, `Stat`, `Meter`, `Avatar`, `Divider` in `components/dashboard/ui.tsx`) must stay thin wrappers over shadcn primitives; they may add Axiom tokens and layout, never new interaction behaviour.
- Styling comes from Axiom Tailwind tokens (`ink-*`, `accent`, `paper`, `shadow-soft`) layered on shadcn components. Do not introduce a parallel component library.
- The marketing site (`web/app/page.tsx` and its section components) and the auth screens are intentionally custom and are exempt from this rule. `app/onboarding` follows the dashboard rule.


## Testing

Run `make test` in `api/`. Put Go tests beside the code they cover in `*_test.go` files using the standard `testing` package. For frontend changes, run `npm run build` in `web/` and verify affected flows in the browser with both servers running.

## Commits and Pull Requests

Use short, imperative commit subjects. In pull requests, describe the behavior change, list verification steps, link the relevant issue when available, and include screenshots for visible UI changes. Call out any migration or environment changes.
