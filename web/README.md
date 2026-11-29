# Axiom — Landing Page

An enterprise-style landing page for an AI customer-experience platform, built with Next.js, TypeScript, and Tailwind CSS.

> This is an original design inspired by the structure of modern AI-agent platforms. It does not copy Chatbase's assets, illustrations, or marketing copy. The brand "Axiom" and all customer names/metrics are placeholders.

## Stack

- Next.js 15 (App Router)
- React 19
- TypeScript
- Tailwind CSS 3
- shadcn/ui (Radix primitives) for the dashboard; the landing page and auth screens are custom


## Run

```bash
npm install
npm run dev
```

Open http://localhost:3000.

Production:

```bash
npm run build
npm start
```

## Structure

```text
web/
├── app/
│   ├── globals.css          # tokens, component utilities, grid/marquee helpers
│   ├── layout.tsx           # fonts, metadata
│   ├── page.tsx             # landing page composition
│   ├── login/page.tsx       # sign in
│   ├── signup/page.tsx      # create workspace
│   ├── forgot-password/page.tsx
│   ├── demo/page.tsx        # book a demo
│   └── not-found.tsx        # styled 404
├── components/
│   ├── site-header.tsx      # sticky nav, announcement bar, mobile menu
│   ├── hero.tsx             # headline, CTAs, trust line
│   ├── product-mock.tsx     # CSS-built dashboard preview
│   ├── trust-bar.tsx        # logo marquee
│   ├── use-cases.tsx        # support / sales / guidance cards
│   ├── features.tsx         # bento feature grid
│   ├── lifecycle.tsx        # interactive Build/Test/Deploy/Optimize tabs
│   ├── proof.tsx            # dark metrics + testimonial section
│   ├── trust-integrations.tsx
│   ├── pricing.tsx          # monthly/yearly pricing
│   ├── faq.tsx              # native details/summary accordion
│   ├── cta-footer.tsx
│   ├── auth-shell.tsx       # split auth layout + aside
│   ├── auth-form.tsx        # login/signup form
│   ├── forgot-form.tsx
│   ├── demo-form.tsx
│   └── icons.tsx            # inline SVG icon set + logo
├── tailwind.config.ts
├── tsconfig.json
└── next.config.mjs
```

## Dashboard routes

| Route | Screen |
| --- | --- |
| `/dashboard` | Agents list + plan usage |
| `/dashboard/[agent]/backstage` | Conversational ops over conversations |
| `/dashboard/[agent]/playground` | Channel config + live preview |
| `/dashboard/[agent]/instructions` | Instructions, guardrails, model |
| `/dashboard/[agent]/sources` | Data sources + storage |
| `/dashboard/[agent]/actions` | Action catalog + enable toggles |
| `/dashboard/[agent]/procedures` | Procedures + templates |
| `/dashboard/[agent]/widgets` | Widget library |
| `/dashboard/[agent]/conversations` | Transcript viewer |
| `/dashboard/[agent]/analytics` | KPIs, topics, sentiment, actions |
| `/dashboard/[agent]/tests` | Simulated tests + pass rates |
| `/dashboard/[agent]/contacts` | Contacts table |
| `/dashboard/[agent]/channels` | Channel deployment |
| `/dashboard/[agent]/integrations` | Integration connections |
| `/dashboard/[agent]/outbound` | Campaigns |
| `/dashboard/[agent]/settings` | Agent settings + danger zone |
| `/dashboard/helpdesk` | Ticket inbox + detail |
| `/dashboard/workspace` | Members, roles, usage, billing |

The dashboard uses mock data from `lib/mock.ts`. There is no backend yet; toggles and the Publish button are local UI state.

## Design notes

- Palette: warm paper `#F7F6F2`, near-black `#0B0B0E`, electric blue `#2F5BFF`.
- Type: Inter for UI, Instrument Serif italic for accent phrases.
- Sections alternate paper, cream, and dark ink for rhythm.
- All visuals are built with CSS/SVG, so there are no image assets to license.
- Responsive: single column on mobile, bento and two-column layouts from `md`/`lg`.

## Next

The dashboard can reuse the same tokens and primitives:

1. `app/(dashboard)/layout.tsx` — sidebar + top bar shell
2. Agents list → agent workspace
3. Build screens: instructions, data sources, actions, procedures, widgets, voice
4. Playground with channel tabs and live preview
5. Activity, analytics, tests, contacts
6. Helpdesk inbox
7. Workspace settings: members, roles, plans, billing, usage, API keys
