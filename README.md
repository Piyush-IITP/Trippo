# Trippo — Plan every stop. Split every rupee.

**Live App URL:** [https://trippo-split.vercel.app](https://trippo-split.vercel.app)  
**Interactive 1-Click Demo:** [https://trippo-split.vercel.app/trips/11111111-1111-4111-8111-111111111111](https://trippo-split.vercel.app/trips/11111111-1111-4111-8111-111111111111)

---

## 1. Overview & Smart Contextual Assistant Behavior

**Trippo** is a collaborative, mobile-first group trip planner and expense-settlement application built with **Next.js 15 (App Router, TypeScript)**, **Tailwind CSS v4**, **Supabase (PostgreSQL + Auth + Realtime)**, **Leaflet**, **Recharts**, and **@dnd-kit**.

Rather than behaving like a passive spreadsheet, Trippo acts as a **smart contextual trip assistant** that automatically adapts decisions to each traveler's real timeline and role:

1. **Automatic Join/Leave Eligibility:** Using each member's recorded `joined_at` and optional `left_at` timestamps evaluated in the trip's timezone (`dayKey(date, trip.timezone)`), Trippo automatically excludes late joiners (e.g., **Neha** joining on Day 4) from prior days' expenses and excludes early leavers (with inclusive leave-day fairness) from subsequent days' bills.
2. **Role-Gated Admin Overrides:** Non-eligible members remain locked on out-of-window expense checklists by default; only a Trip Admin can explicitly enable **Admin Override** (enforced both in UI and Postgres RPCs) for shared exceptions.
3. **Minimal-Transfer Debt Settlement:** Instead of generating redundant `N*(N-1)` or circular `A -> B -> C -> A` transfers, Trippo computes integer minor-unit net balances and runs exact **Bitmask Dynamic Programming** (`optimalSettlement`) to find the provably minimum number of settlement payments.
4. **AI Stop Suggestions & Quick-Add with Graceful Fallback:** Natural-language bills (`"Riya paid 2400 for Jaipur dinner"`) and stop highlights (`/api/stops/insights`) use **Gemini (`gemini-3.5-flash-lite`)** when `GEMINI_API_KEY` is configured and degrade automatically to deterministic regex/curated offline fallbacks when unavailable.

---

## 2. Feature List

Full requirement-by-requirement code and test mapping lives in [`docs/REQUIREMENTS_TRACE.md`](docs/REQUIREMENTS_TRACE.md).

- **Trip & Group Management:** Create trips with custom currency & timezone; invite friends via 8-character crypto-random invite links & QR codes; manage `admin` / `member` roles; record join & departure timestamps; close/reopen trips cleanly (enforced in DB triggers + RLS).
- **Multi-Stop Route Planner & Interactive Map:** Insert intermediate stops (e.g., _Ajmer_ between _Jaipur_ and _Pushkar_) without losing downstream leg modes; reorder stops via drag-and-drop or keyboard Up/Down buttons; choose among **6 travel modes per leg** (`car`, `bus`, `train`, `flight`, `bike`, `walking`); edit arrival, departure, duration hours, and notes; view numbered Pins, transport SVGs, curved multi-modal legs, and distance/time approximations on a pinch-zoomable Leaflet map (`Night` / `Atlas` switch).
- **Deterministic Integer Expense Splits:** Log bills in exact minor units (paise/cents) with **Equal**, **Shares**, **Percent**, and **Exact** split modes; upfront **Fixed Costs** preserve explicit participants across late joiners; filter and search bills live.
- **Live Net Balances & Audit Trail:** Scrollable live balances strip with color-independent `+`/`−` and `Owed`/`Owes`/`Settled` labels, a chronological **Day-by-Day Balance Time-Travel** slider, and a clickable **"Why do I owe this?"** per-member audit breakdown modal.
- **End-of-Trip Analytics & One-Tap Payouts:** Total spend, per-person share, Category-Wise Donut chart, Day-Wise Spending Trend, Paid vs. Consumed grouped bar chart, minimized transfer plan, **UPI QR / Bank Transfer (NEFT/IFSC)** payout inspector, **Mark Settled** (full or partial + undo without inflating trip spend), WhatsApp summary export, and printable PDF trip summary.

---

## 3. Extra Features Table

| Extra Feature                         | Location                                               | Behavior                                                                            |
| ------------------------------------- | ------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| Day-Level Timezone Late-Joiner Logic  | `AddExpenseModal` & `src/lib/finance.ts`               | Inclusive leave day (`left_at`) & day-granularity joiner check (`joined_at`)        |
| Bitmask DP Minimal Transfers          | Settlement tab (`optimalSettlement`)                   | Provably minimum transfers for `N <= 14` non-zero balances                          |
| "Why Do I Owe This?" Audit Sheet      | Tap any card in `LiveBalancesBar`                      | Itemized paid amounts, consumed shares & pre-join/post-leave exclusions             |
| Balance Time-Travel Slider            | `LiveBalancesBar` (`All Days` slider)                  | Filter live net balances chronologically Day 1 through Day N                        |
| Mark Settled (Full / Partial) + Undo  | Settlement transfer cards & `UpiQrModal`               | Records Bank/UPI repayments cleanly without inflating total spend charts            |
| UPI QR + UPI Number + Bank Payouts    | `MemberPayoutAccountsCard` & `UpiQrModal`              | Switch between scannable UPI QR / deep link and copyable NEFT/IFSC details          |
| Shares & Percent Split Modes          | `AddExpenseModal`                                      | Weighted ratio & 100% splits with payer-first minor-unit remainder rounding         |
| Interactive Pin & Transport SVG Map   | `RouteMapInner.tsx` (`Night` / `Atlas`)                | Numbered pins, curved legs, 6 transport SVGs, pinch zoom & OSRM geometry            |
| Travel Mode Duration & Km Badges      | `TravelModeConnector.tsx` & `src/lib/route.ts`         | Deterministic surface (`x1.25`) & flight (`+2h` airport buffer) estimates           |
| Stop Insights ("Explore City")        | `StopCard` (`/api/stops/insights`)                     | Rate-limited Gemini city highlights with graceful offline message fallback          |
| Location Autocomplete Suggestions     | `LocationAutocompleteInput` & `/api/locations/suggest` | Instant curated travel hubs + live Nominatim suggestions on Origin, Stops & Profile |
| Profile Avatar Picker & Theme Capsule | `/profile` (`AvatarPickerModal`, `ThemeToggleSwitch`)  | 12 preset vector avatars or custom file upload + persistent Light/Dark switch       |
| Property & Accessibility Test Suite   | `src/lib/finance.test.ts` & `src/components/__tests__` | `fast-check` 200-trial invariants + RTL form validation + `axe-core` audits         |

---

## 4. Tech Stack

- **Framework & UI:** Next.js 15 (App Router), React 19, TypeScript (`strict: true`), Tailwind CSS v4, `lucide-react`, `sonner`
- **Database, Auth & Realtime:** Supabase (PostgreSQL, Row-Level Security, atomic `FOR UPDATE` PL/pgSQL RPCs, Supabase Auth, Realtime `postgres_changes`) with automatic **Local Sandbox Mode** (`localStorage` + multi-tab `BroadcastChannel`) when Supabase env vars are omitted
- **Maps & Geocoding:** `leaflet`, `react-leaflet`, OpenStreetMap tiles, Nominatim geocoding with built-in Indian & global travel hub coordinate fallbacks (`src/lib/geocoding.ts`)
- **Drag & Drop & Visualizations:** `@dnd-kit/core`, `@dnd-kit/sortable`, dynamically loaded `recharts` panels, `qrcode.react`
- **Validation & AI:** `zod`, `@google/genai` (`gemini-3.5-flash-lite`) with regex fallback
- **Testing & Quality:** `vitest`, `fast-check`, `@testing-library/react`, `axe-core`, `eslint-plugin-jsx-a11y`, `prettier`

---

## 5. Architecture Diagram

```mermaid
flowchart LR
  UI["Client UI (Next.js App Router, React 19, Tailwind)"] -->|"Validates & mutates"| Store["Unified Data Access Layer (src/lib/trip-store.ts → src/lib/store/*)"]
  Store -->|"Deterministic math"| Finance["Pure Finance & Route Engines (src/lib/finance.ts, route.ts)"]
  Store -->|"Cloud mode (RLS + Realtime)"| Supabase["PostgreSQL + Row-Level Security + Atomic RPCs"]
  Store -->|"Zero-config demo fallback"| Sandbox["Local Storage + BroadcastChannel Sync"]
  UI -->|"Quick-Add & City Tips"| API["Rate-Limited Zod API Routes (/api/parse-expense, /api/stops/insights)"]
  API -->|"When GEMINI_API_KEY set"| Gemini["Gemini API (gemini-3.5-flash-lite)"]
  API -->|"Offline / key omitted"| Regex["Deterministic Regex Fallback"]
  UI -->|"Dynamic import (ssr: false)"| Maps["Leaflet + OpenStreetMap + OSRM Route Polyline"]
```

---

## 6. Setup Steps

### 1. Install Dependencies

```bash
pnpm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

### 3. Provision Supabase Database (Optional for Cloud Mode)

Open the **Supabase SQL Editor** and execute [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql). This creates all 6 tables (`trips`, `trip_members`, `route_stops`, `expenses`, `expense_splits`, `trip_activities`), foreign-key and `expense_date` indexes, RLS policies, Realtime publications, and atomic server-enforced RPC functions. Omit Supabase variables to run locally in **Local Sandbox Mode**.

### 4. Run Locally & Build

```bash
pnpm dev        # Start development server at http://localhost:3000
pnpm build      # Build production bundle
pnpm start      # Serve production build
```

---

## 7. Environment Variables

| Variable                        | Required               | Description                                                                                                                             |
| ------------------------------- | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`      | Optional (Cloud sync)  | Supabase project URL (`https://your-project.supabase.co`).                                                                              |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Optional (Cloud sync)  | Supabase public anonymous key for client auth & RLS-scoped queries.                                                                     |
| `SUPABASE_SERVICE_ROLE_KEY`     | Optional (Server seed) | Server-only Supabase service-role key (used strictly inside `/api/demo/seed`).                                                          |
| `GEMINI_API_KEY`                | Optional (AI features) | Enables Gemini Flash parsing in `/api/parse-expense` and city insights in `/api/stops/insights`; falls back automatically when omitted. |
| `NEXT_PUBLIC_APP_URL`           | Optional               | Production origin used for invite URLs (defaults to `http://localhost:3000`).                                                           |

---

## 8. How Late-Joiner Eligibility & Settlement Logic Work (Worked Example)

All money math runs exclusively in **integer minor units** (`paise` / `cents`, never IEEE-754 floats) inside [`src/lib/finance.ts`](src/lib/finance.ts).

### Worked Example: Royal Rajasthan Roadtrip (Aman, Riya, Karan, Neha)

1. **Mid-Route Stop Insertion (`Ajmer` between `Jaipur` & `Pushkar`):**  
   Inserting _Ajmer_ shifts downstream `stop_order` indexes (`Delhi 0 -> Jaipur 1 -> Ajmer 2 -> Pushkar 3 -> Udaipur 4`) atomically while keeping `Delhi -> Jaipur` (`train`) and `Pushkar -> Udaipur` (`bus`) intact and guaranteeing Origin `stop_order === 0` holds `travel_mode_from_prev = null`.
2. **Upfront Fixed Cost (Day 1 — `Jaipur Heritage Haveli Hotel`, ₹9,000 = `900000` paise):**  
   Marked `is_fixed_cost: true` paid by Aman (`+900000`) and explicitly split among `[Aman, Riya, Karan]`: each consumes `300000` paise (`₹3,000`). **Neha** (`joined_at: Day 4`) is excluded.
3. **Day-Level Late-Joiner Rule (Day 2 Dinner vs. Day 4 Scooter):**
   - **Day 2 Dinner (`₹2,400`, `expense_date: 2026-03-02`):** `dayKey(Neha.joined_at, 'Asia/Kolkata')` (`2026-03-04`) is after `2026-03-02`, so Neha is automatically disabled & excluded (`[Aman, Riya, Karan]` split `₹800` each).
   - **Day 4 Scooter (`₹1,200`, `expense_date: 2026-03-04`):** `2026-03-04 <= 2026-03-04`, so Neha is automatically eligible **even if the scooter was logged before her afternoon join timestamp** (`[Aman, Riya, Karan, Neha]` split `₹300` each).
4. **Remainder-Exact Division:**  
   If `₹100.00` (`10000` paise) splits equally 3 ways, integer division gives `Math.floor(10000 / 3) = 3333` with remainder `1` assigned **payer-first**: `3334 + 3333 + 3333 = 10000` paise **always**.
5. **Minimal Debt Settlement (Bitmask DP):**  
   Net balances always sum strictly to `0` (`sum(paid) - sum(consumed) == 0`). For `N <= 14` non-zero balances, `optimalSettlement(net)` partitions debtors and creditors into the maximum count $k$ of disjoint zero-sum subsets, producing at most $N - k$ transfers and resolving circular debts (`A -> B -> C -> A`) directly to `0` transfers. Marked repayments (`[Settlement] ...`) adjust net balances without inflating Total Trip Spend.

---

## 9. Testing & Coverage

```bash
pnpm typecheck      # tsc --noEmit (strict: true)
pnpm lint           # ESLint (next/core-web-vitals, next/typescript, jsx-a11y/recommended)
pnpm test           # Vitest unit, property-based & component accessibility tests
pnpm test:coverage  # V8 coverage report across src/lib/**
```

Latest verified test run (`pnpm test:coverage`):

- **6 test files, 34 tests passing** (unit specs + 200-trial `fast-check` property invariants + React Testing Library validation/keyboard reorder/autocomplete tests + `axe-core` zero serious/critical violation checks).
- **Observed V8 Coverage across `src/lib/**`:** **90.78% Statements · 76.37% Branches · 97.14% Functions · 93.48% Lines** (`finance.ts`: `92.56%` stmts / `93%` lines; `route.ts`: `84.61%` stmts / `86.95%` lines; `geocoding.ts`: `92.72%` stmts; `places-catalog.ts`: `100%`; `demo-data.ts`: `100%`; `nl-parser.ts`: `92.59%` stmts).
- Continuous integration runs lint, type-check, and coverage automatically via [`.github/workflows/test.yml`](.github/workflows/test.yml).

---

## 10. Security Notes

- **Row-Level Security & Server Enforcement:** All 6 Postgres tables enforce RLS via `is_trip_accessible()`. Role changes, early-departure stamping, trip close/reopen, and `override_ineligible` overrides check `is_trip_admin_for()` inside database RPCs rather than relying on UI hiding. `001_initial_schema.sql` includes a schema audit query verifying zero tables have `relrowsecurity = false`.
- **Joined & Closed Trip Controls:** Trip invite codes use 8 unambiguous cryptographic characters (`crypto.getRandomValues` in `src/lib/trip-store.ts`), and `join_trip_by_code` rejects closed trips.
- **Input Validation, Rate Limiting & Headers:** `/api/parse-expense`, `/api/stops/insights`, and `/api/demo/seed` validate payloads with `zod`, enforce per-IP sliding/fixed windows via `src/lib/rate-limit.ts`, and return sanitized error messages (`src/lib/logger.ts`, zero stack-trace leaks). `next.config.ts` sets `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `X-Frame-Options: DENY`, `Permissions-Policy`, and an explicit CSP header. Zero `dangerouslySetInnerHTML` on user/AI data.
- **Dependency Hygiene:** `pnpm audit --prod` reports **0 known vulnerabilities** (`postcss >= 8.5.23` pinned in `pnpm-workspace.yaml`).

---

## 11. Accessibility Notes

- **Automated WCAG Checks:** `eslint-plugin-jsx-a11y/recommended` enforces zero lint errors across every page/component, and `axe-core` tests assert zero `serious` or `critical` violations on `AddExpenseModal`, `StopCard` list, and `LiveBalancesBar`.
- **Keyboard & Focus Management:** `Modal` (`src/components/ui/dialog.tsx`) traps `Tab`/`Shift+Tab` focus, restores trigger focus on close, and dismisses cleanly on `Escape`. Every stop offers explicit **Move stop up** / **Move stop down** keyboard buttons alongside `@dnd-kit` keyboard drag sensors.
- **Semantic Labeling & Screen-Reader Parity:** Form controls pair explicit `<label htmlFor>` / `aria-label`, validation errors use `role="alert"` inside `aria-live="polite"` linked by `aria-describedby`, live balances pair colors with `+`/`−` and `Owed`/`Owes`/`Settled` text cues, Recharts visualizations include `sr-only` numerical summaries, and `globals.css` honors `@media (prefers-reduced-motion: reduce)`.

---

## 12. Screenshots (Compressed WebP Visuals)

All repository visual assets are compressed under **150 KB** (`public/images/`):

- [`public/images/hero-roadtrip.webp`](public/images/hero-roadtrip.webp) _(70.9 KB)_ — Twilight highway hero backdrop used across landing and workspace views.
- [`public/images/dest-rajasthan.webp`](public/images/dest-rajasthan.webp) _(120.8 KB)_ — Featured **Royal Rajasthan Roadtrip** card (`RAJASTHAN6`).
- [`public/images/dest-coastal.webp`](public/images/dest-coastal.webp) _(138.6 KB)_ — Custom itinerary card for coastal & multi-modal routes.

_(Launch the live 1-click demo at [https://trippo-split.vercel.app/trips/11111111-1111-4111-8111-111111111111](https://trippo-split.vercel.app/trips/11111111-1111-4111-8111-111111111111) to inspect the interactive Route Map, Expense Ledger, Late-Joiner Breakdown, and Settlement Analytics screens.)_

---

## 13. Declared Libraries & Attribution

- **UI & Framework:** `next`, `react`, `react-dom`, `tailwindcss`, `class-variance-authority`, `clsx`, `tailwind-merge`, `lucide-react`, `sonner`
- **Backend & Validation:** `@supabase/supabase-js`, `@supabase/ssr`, `zod`, `@google/genai`
- **Maps, DnD, Charts & QR:** `leaflet`, `react-leaflet` (OpenStreetMap / OSRM / Nominatim), `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`, `recharts`, `qrcode.react`
- **Tooling & Testing:** `vitest`, `@vitest/coverage-v8`, `fast-check`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`, `axe-core`, `jsdom`, `eslint-plugin-jsx-a11y`, `prettier`
