# CLAUDE.md — travelmate_dashboard

The authoritative guide for everyone, people and coding agents, working on this repository. Follow it. When a request conflicts with these rules, say so and propose a compliant alternative before changing code.

The rules describe the **target** way of building. Some existing code doesn't follow them yet (see [Known debt](#known-debt)). New code always follows them; old code is brought up to them when you change it substantially, never in a big-bang rewrite.

---

## What this project is

`travelmate_dashboard` is the staff admin app for TravelMate: bookings, flight ticketing and refunds, pricing, content (CMS, FAQ, policies), support chat and tickets, training (academy), reports, staff and roles.

- **The backend (`travelmate_backend`) is the only source of truth.** The dashboard never calls Amadeus, Flutterwave or any partner directly, and never computes money, prices or permissions itself: it shows what the API returns and sends what staff choose.
- **Staff can move money** (refunds, pricing). Treat every change as security-relevant.
- **The API checks every permission again.** Hiding a page is for clarity, not security.

---

## Commands

```bash
npm install
npm run dev          # http://localhost:3001
npm run build        # production build
npm run lint         # ESLint (next lint)
npm run typecheck    # tsc --noEmit — must not report MORE errors than development
npm test             # Vitest (unit + component tests, MSW fake backend)
```

Environment (Vercel or `.env.local`):

| Variable | Meaning |
|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | Backend API base. Production project: the live backend only. Preview/local: the development backend (`staging-api.travelmateglo.com`). Never point a preview at the live backend. |
| `NEXT_PUBLIC_FEATURE_FLIGHTS` | `on` shows flights pages (product switch, `src/config/features.ts`). Unset = off. |

`NEXT_PUBLIC_*` values are built into the bundle: never put a secret in one.

---

## Branches and releases

- Work on a branch from `development`; open the PR into **`development`**. It deploys to **testing-admin.travelmateglo.com** (development backend). Check your change there.
- Release = PR **`development` → `production`**. Vercel deploys `production` to the live dashboard on merge.
- Never push to `production` or `development` directly. Never `git stash` in a shared checkout.
- A dashboard change that needs a backend change ships after (or with) the backend release, never before.

---

## Tech stack

| Concern | Library | Notes |
|---|---|---|
| Framework | Next.js 15 (App Router) + React 18 | Mostly client components |
| Language | TypeScript, `strict: true` | |
| Styling | Tailwind CSS v4 | Brand blue `#023E8A`, orange `#FF6F1E` |
| UI primitives | Radix UI via shadcn components in `src/components/ui` | Reuse before building new |
| Icons | `lucide-react` | Don't add another icon set |
| HTTP | Axios, one shared instance | Calls go through the Next proxy route |
| Server state | **TanStack Query** for feature modules (provider in `app/providers`); legacy hooks in `hooks/api` | See [Data fetching](#data-fetching) |
| Forms | Formik + Yup | Keep for consistency |
| Charts | Recharts | `chart.js` is unused: don't use it |
| Rich text | Tiptap | |
| Toasts | `sonner` via `src/utils/toasters.ts` | |
| Dates | `date-fns` | |

Adding a dependency needs a reason in the PR description: no second library for something the stack already does.

---

## Project structure

```
src/
├── app/                     # routes only: layouts, pages, route handlers
│   ├── Dashboard/<area>/    # one folder per dashboard area (page.tsx composes)
│   ├── auth/, invitations/  # public pages
│   └── api/proxy/[...path]/ # server proxy to the backend (all API calls)
├── features/<domain>/       # TARGET home for all new product code (below)
├── components/ui/           # shared primitives (shadcn/Radix)
├── shared/                  # app-wide config, lib, types (no feature imports)
├── config/                  # env, api paths, product switches, links
├── lib/                     # auth session, backend address, utils
├── context/                 # React context providers (auth, chat)
└── middleware.ts            # redirects signed-out users to /auth/login
```

Feature module (new code):

```
src/features/<domain>/
├── api.ts          # typed request functions + request/response types
├── hooks.ts        # data hooks (queries/mutations) used by components
├── components/     # this domain's UI
├── types.ts        # domain types shared by the module (if api.ts gets large)
└── index.ts        # the module's public exports
```

Legacy layout (being migrated, don't add new domains here): `services/<domain>` (requests), `hooks/api/<domain>` (hooks), `components/pages/<area>` and `components/molecues` (UI), `components/reuseables`, `widgets/`. When you substantially change a domain, move it into `features/<domain>` in its own PR or commit.

### Dependency direction

```
app/  →  features/<domain>  →  components/ui, shared, lib, config
```

- `app/` composes features; it holds no request code and little logic.
- A feature never imports another feature's internals. Shared needs go to `shared/` or `components/ui`; cross-domain screens are composed in `app/`.
- `shared/`, `components/ui`, `lib/` never import from `features/` or `app/` (enforced for `shared/` by ESLint).

---

## Architecture rules

1. **No requests in components or pages.** Components call hooks; hooks call the domain's `api.ts` (legacy: `services/`).
2. **One HTTP client.** Use the shared Axios instance (today `src/hooks/initializers/useAxiosDefaults.ts`). It attaches the token, refreshes it on 401 and routes through the proxy. Never create another instance, call `fetch` to the backend, or handle token refresh in a component.
3. **Endpoints live in one place.** Paths come from `src/config` (`env.api.*`), with the trailing slash the backend expects. No hard-coded URLs in features.
4. **Type every request and response.** No `any` in API types. Mirror the backend's field names (snake_case); convert only if a component needs it.
5. **Errors become words.** Hooks turn API errors into a short message for staff (the backend's `message`/`detail` when present, else a plain fallback). Never show raw JSON, status codes or stack traces.
6. **Every data view has four states:** loading (skeleton), empty (says what would appear and why), error (message + retry), and data.
7. **Lists are paginated, filtered and sorted by the backend.** Never fetch everything to filter in the browser.
8. **Route files stay thin.** `page.tsx` reads params, checks access and renders feature components.

---

## Data fetching

- **New data hooks use TanStack Query** (`@tanstack/react-query`, provider `src/lib/query-client.tsx` mounted by `app/providers`; example: `src/features/qr-codes/hooks.ts`). It gives caching, request de-duplication, retries and invalidation instead of hand-written `useState`/`useEffect` loading code.
  - Query keys: `[domain, resource, params]`, for example `["flights", "queue", { tab, page }]`, defined next to the hook.
  - Mutations invalidate exactly the queries they change. No manual refetch chains.
  - Don't poll faster than every 30 s; prefer the WebSocket where the backend sends events.
- Existing hooks keep their `{ data, loading, error }` shape until their domain moves to `features/`.
- No data fetching in `useEffect` inside components.

---

## Access control

- What an admin can do comes from `GET /api/admin/me/access/` (`hooks/api/admin/access`, type `Capability`). Super admin = `is_superuser`.
- **Every dashboard area declares its capability** in `src/shared/config/navigation.ts` (`requires`, or `requiresSuperuser`) **and** its page checks it, showing a "you don't have access" state rather than an empty page.
- A new area is one change across both repos: backend `core/applications/users/access.py` (AREAS + permission group) → `Capability` type → navigation entry → page guard.
- Actions inside a page that need extra rights (refunds need Flights Operations **and** Finance) are hidden or disabled with an explanation when the admin lacks them.
- Product switches (`src/config/features.ts`): an area for a product that is off is hidden (`product` on the nav item) and its page shows nothing.

---

## UI rules

- **Every feature explains itself.** A short help text sits next to each tab, section, button group and column whose purpose isn't obvious, in the same PR as the feature. Plain words, no jargon.
- **Destructive or money actions confirm first:** a dialog that states exactly what will happen ("Refund ₦717,192.09 to the customer's card") and collects the reason the backend requires. Disable the button while sending; never allow a double submit.
- Show money with its currency and the backend's amount; never round or convert in the browser.
- Show dates with `date-fns`, with the time zone when the time matters (deadlines, ticketing).
- Accessible by default: real `<button>`/`<a>`/`<label>`, visible focus, `aria-label` on icon-only buttons, text contrast 4.5:1. Keyboard users can do everything.
- Responsive down to 768 px (tablet); tables scroll horizontally in their own box.
- Reuse `components/ui` primitives. A new primitive goes there, generic and documented, not in a feature.

---

## Performance

- Keep pages client-only where they need interactivity, but load heavy pieces lazily: `next/dynamic` for Tiptap, charts and rarely opened dialogs.
- Import icons and `date-fns` functions individually (tree-shaking); never import a whole library.
- Memoise expensive list rows and derived data only when profiling shows a need; don't scatter `useMemo`.
- Debounce search inputs (300 ms) and cancel stale requests (TanStack Query does this; legacy hooks use an `AbortController`).
- Images through `next/image` for new code, with width and height set.

---

## Security

- Tokens live only where `src/lib/auth-session.ts` puts them; never write tokens or personal data to `localStorage`, logs or analytics.
- `dangerouslySetInnerHTML` only for CMS content that the backend sanitised; never for anything a customer typed.
- Never trust the URL: validate route params (`src/shared/lib/routeParams.ts`) before using them in a request.
- Never print customer personal data (passport, phone, card digits) beyond what the task needs; mask it in lists.
- Secrets never go in `NEXT_PUBLIC_*` variables or the repo.

---

## Code style

- TypeScript strict. No new `any`, no `@ts-ignore` (use `@ts-expect-error` with a reason if truly needed).
- Components: PascalCase files and names (`RefundDialog.tsx`). Hooks: `useThing`. Folders in `features/`: kebab-case.
- One component per file; files over ~300 lines are split.
- Named exports in new code (default exports only where Next.js requires them: `page.tsx`, `layout.tsx`, route handlers).
- Comments say **why**, not what. Link the backend plan item when a screen implements one (for example `flights_plan.md F6`).
- No commented-out code, no `console.log` in commits.

---

## Testing

`npm test` runs Vitest (`vitest.config.ts`, setup in `src/test/`). Render components that use queries with `renderWithQuery` (`src/test/render.tsx`); fake the backend with MSW handlers (`server.use(...)`): a request no handler answers fails the test. Example: `src/features/qr-codes/`.

- **Vitest + React Testing Library + MSW** for hooks, API functions and components with logic (forms, confirm dialogs, permission states).
- **Playwright** for the few critical flows: sign-in, refund, ticketing queue actions.
- A bug fix comes with a test that fails without it, once the setup exists.

Every PR: `npm test` passes, `npm run typecheck` reports no more errors than `development`, `npm run build` passes, and the change is clicked through on testing-admin with an account that has, and one that lacks, the permission.

---

## Forbidden

- Calling a partner or the backend outside the shared client and proxy.
- Computing prices, refunds, markups or permissions in the browser.
- New code in the legacy folders (`services/`, `hooks/api/`, `components/molecues`, `components/pages`, `components/reuseables`, `widgets/`) for a new domain.
- A second library for something the stack already covers (icons, charts, forms, toasts, HTTP, dates).
- Pointing a preview or local build at the live backend.
- Disabling a lint or type rule to make a change pass.
- Shipping a feature without its help text, its permission check, or its loading/empty/error states.

---

## Pull request checklist

- [ ] Branch from `development`, PR into `development`.
- [ ] Follows the structure and dependency direction above (new domain code in `features/`).
- [ ] Every new area: capability in navigation + page guard (+ backend AREAS in the backend PR).
- [ ] Help text next to each new feature.
- [ ] Loading, empty and error states.
- [ ] Money/destructive actions confirm and can't double submit.
- [ ] `npm test` passes. `npm run typecheck`: no new errors. `npm run build` passes. `npm run lint` clean for the files you touched.
- [ ] Checked on testing-admin.travelmateglo.com with and without the permission.
- [ ] No secrets, tokens or personal data in code, logs or screenshots.

---

## Known debt

Fix these step by step; never add to them.

| Debt | Target |
|---|---|
| 132 TypeScript errors on `development` (24 Dec 2026), mostly `components/molecues` and `hooks/api` | Count only goes down; at 0, remove `typescript.ignoreBuildErrors` from `next.config.ts` |
| `eslint.ignoreDuringBuilds: true`, and `rules-of-hooks`, `exhaustive-deps`, `no-explicit-any`, `jsx-key` turned off | Turn them back on one at a time, fixing what each reports, then lint in the build |
| Tests only for QR codes so far (Vitest + RTL + MSW set up 24 Dec 2026) | Tests for each domain as it moves to `features/`; Playwright for the critical flows |
| The shared Axios instance lives in `hooks/initializers/` (services import from hooks) | Move it to `src/lib/api-client.ts` (re-export the old path until callers move) |
| Hand-written loading/error state in `hooks/api/*` (TanStack Query is installed; QR codes use it) | TanStack Query as each domain moves to `features/` |
| Legacy folders (`services`, `hooks/api`, `components/molecues` (sic), `components/pages`, `components/reuseables`, `widgets`) | Move domain by domain into `features/<domain>` |
| `chart.js` / `react-chartjs-2` installed but unused | Remove |
| Mixed route casing (`/Dashboard` vs `/dashboard`) | Keep `/Dashboard` for existing links; new routes lower-case under it |
