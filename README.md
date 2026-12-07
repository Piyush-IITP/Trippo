# Trippo — Plan every stop. Split every rupee.

Trippo is a real-time, mobile-first group trip planning and expense-splitting web application built with **Next.js 15 (App Router, TypeScript)**, **Tailwind CSS**, **Supabase (PostgreSQL + Auth + Realtime)**, **Leaflet**, **Recharts**, and **@dnd-kit**.

It solves the real-world headaches of group travel: inserting stops mid-route without breaking transport legs, excluding late joiners and early leavers from out-of-window bills, keeping every paise/cent exact with integer minor-unit arithmetic, and minimizing settlement transfers (including resolving circular debts) with instant UPI QR codes and WhatsApp summaries.

---

## ✨ Live Demo & Evaluator Mode

You can explore the entire application in **under 60 seconds** with zero account setup:

1. Open the landing page and click **"Launch Interactive Demo"**.
2. Trippo loads the pre-seeded **Royal Rajasthan Roadtrip** (`Delhi → Jaipur → Ajmer → Pushkar → Udaipur`):
   - **Members:** Aman (*Admin*, Day 1), Riya (*Member*, Day 1), Karan (*Member*, Day 1), and Neha (*Late Joiner*, Day 4).
   - **Expenses:** Upfront Jaipur Heritage Hotel (₹9,000 fixed cost), Chokhi Dhani Dinner (₹2,400), Pushkar Camel Safari (₹1,500), Scooter Rental (₹1,200 on Day 4 including Neha), and Udaipur Lake Pichola Lunch (₹2,000).
3. Use the floating **Demo Persona Switcher** at the bottom of the screen to switch between **Aman (Admin)**, **Riya (Member)**, **Karan (Member)**, and **Neha (Late Joiner)** to test role-gated Admin controls (Override Ineligible Members, Mark as Left, Close Trip) and live balances.
4. Click **Reset** on the Demo Persona bar anytime to restore the clean demo scenario.

---

## 🧱 Tech Stack

- **Framework:** Next.js 15 (App Router, React 19, TypeScript)
- **Styling & UI:** Tailwind CSS v4, custom accessible UI primitives (`cva`, `clsx`, `tailwind-merge`), `lucide-react`, `sonner` toasts
- **Database, Auth & Realtime:** Supabase (PostgreSQL, Row-Level Security, atomic PL/pgSQL RPCs, Supabase Auth, Realtime `postgres_changes`) with automatic **Local Sandbox Mode** (`localStorage` + `BroadcastChannel` multi-tab real-time sync) when Supabase keys are omitted
- **Maps & Geocoding:** `leaflet` + `react-leaflet` + OpenStreetMap tiles + Nominatim geocoding with built-in offline hub coordinate fallbacks
- **Drag & Drop:** `@dnd-kit/core` + `@dnd-kit/sortable` + mobile move up/down controls
- **Analytics & Settlements:** `recharts` (Donut, Daily Trend Bar, Grouped Paid vs. Consumed), `qrcode.react` (UPI QR codes & Invite QR)
- **Optional AI Quick-Add:** `@google/genai` (`gemini-3.5-flash-lite` structured JSON extraction) with deterministic regex parser fallback
- **Testing:** `vitest`

---

## 🚀 Local Setup & Deployment

### 1. Install Dependencies
```bash
pnpm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```

| Variable | Required | Description |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Optional (for cloud sync) | Your Supabase project URL (`https://xxx.supabase.co`). If omitted, Trippo runs in built-in Local Sandbox Mode with cross-tab `BroadcastChannel` sync. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Optional (for cloud sync) | Your Supabase anonymous public API key. |
| `GEMINI_API_KEY` | Optional | Enables Gemini Flash (`gemini-3.5-flash-lite`) natural-language expense parsing in `/api/parse-expense`. Falls back to a deterministic regex parser if omitted. |
| `NEXT_PUBLIC_APP_URL` | Optional | Base URL used for invite links / OAuth redirects in production (defaults to `http://localhost:3000`). |

### 3. Provision Supabase Database (If using Supabase)
Open your **Supabase SQL Editor** and paste the entire contents of [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql). This creates:
- All 6 tables (`trips`, `trip_members`, `route_stops`, `expenses`, `expense_splits`, `trip_activities`)
- Realtime publication on all core tables
- Row-Level Security policies (`is_trip_accessible`)
- Atomic concurrency-safe RPC functions (`create_trip_with_route`, `join_trip_by_code`, `insert_route_stop_at`, `reorder_route_stops`, `delete_route_stop_and_reindex`, `upsert_expense_with_splits`)

### 4. Run Locally & Test
```bash
pnpm dev        # Start development server at http://localhost:3000
pnpm test       # Run deterministic financial & route unit tests
pnpm typecheck  # Run TypeScript compiler checks
pnpm lint       # Run ESLint checks
pnpm build      # Build production bundle
```

### 5. Deploy to Vercel
1. Push the repository to GitHub/GitLab.
2. Import into Vercel and add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and (optionally) `GEMINI_API_KEY`.
3. Deploy and verify `/`, `/trips`, and `/join/RAJASTHAN6`.

---

## 🧮 Core Algorithms & Architecture (`src/lib/finance.ts` & `src/lib/route.ts`)

Trippo **never uses an LLM for monetary calculations**. All money math lives in pure, unit-tested TypeScript operating in **integer minor units (paise / cents)**.

### 1. Late-Joiner & Early-Leaver Eligibility
Each member carries `joined_at` and optional `left_at` timestamps:
- For regular expenses on `expense_date`, `getMemberEligibility()` includes a member if and only if:
  `joined_at <= expense_date` **and** (`left_at` is null **or** `expense_date <= left_at`).
- Ineligible members appear unchecked and locked with badges like `Joined Mar 4` or `Left Mar 3`.
- **Upfront / Fixed Costs:** Marked expenses (e.g., pre-booked hotels) default to active members so upfront bookings can be split easily.
- **Admin Override:** Trip Admins can toggle *"Admin Override: Allow including late joiners / early leavers"* to override defaults when required.

### 2. Exact Equal-Split Rounding
Floating-point division (`Math.round(100 / 3)`) loses or invents cents. `calculateEqualSplit(amountMinor, memberIds)` sorts participant IDs deterministically, assigns `Math.floor(amountMinor / n)` to everyone, and distributes `amountMinor % n` extra minor units (`+1`) to the first `remainder` sorted members:
- Example: `₹100.00` (`10000` paise) split across 3 members → `₹33.34 + ₹33.33 + ₹33.33 = ₹100.00` **always**.

### 3. Self-Payment & Net Balances
For every member `m`:
$$\text{netBalance}(m) = \text{totalPaid}(m) - \text{totalConsumed}(m)$$
If Aman pays ₹300 for a 3-way split including himself (₹100 each), `totalPaid(Aman) = ₹300` and `totalConsumed(Aman) = ₹100`, giving `+₹200` net owed—his own ₹100 share is netted automatically.

### 4. Minimum-Transaction Debt Simplification
`simplifyDebts(netBalances)` partitions members into **debtors** (`net < 0`) and **creditors** (`net > 0`), sorts both descending, and greedily matches the largest debtor against the largest creditor:
- Resolves circular debts (`A → B ₹100`, `B → C ₹100`, `C → A ₹100`) to **0 transfers**.
- Guarantees at most $N - 1$ transfers across $N$ members and reports exact pairwise debts saved.

### 5. Multi-Stop Route Integrity
`src/lib/route.ts` and Postgres `FOR UPDATE` row locks (`insert_route_stop_at`, `reorder_route_stops`, `delete_route_stop_and_reindex`) allow inserting intermediate stops between any two stops, dragging/moving stops, and updating per-leg travel modes (`car`, `bus`, `train`, `flight`, `bike`, `walking`) while ensuring origin (`stop_order = 0`) always has `travel_mode_from_prev = null`.

---

## 🏆 Implemented Winning Features

- **1-Click Pre-Filled Demo Trip + Floating Persona Switcher:** Instant evaluation of Admin vs. Member vs. Late Joiner roles and reset capability.
- **Interactive Multi-Modal Route Map:** Leaflet + OpenStreetMap with numbered stop markers, popups, color-coded/styled polylines per travel mode, and built-in offline hub coordinates.
- **Instant UPI Deep-Link & QR Settlements:** Generates standard `upi://pay?...` deep links and scannable QR codes next to every simplified settlement transfer.
- **1-Click WhatsApp Summary & Printable PDF Report:** Emoji-formatted WhatsApp settlement summary copier plus dedicated `/trips/[tripId]/settlement` report with `@media print` styling.
- **Natural Language Quick-Add:** Type *"Riya paid 2400 for Jaipur dinner split equally"* to auto-fill via Gemini (`gemini-3.5-flash-lite`) when `GEMINI_API_KEY` is set or deterministic regex fallback otherwise.
- **Visual Analytics Dashboard:** KPI cards, Category-wise Donut chart, Day-wise Spending bar chart, Paid vs. Consumed grouped bar chart, and Member Balance Ledger.
- **Cross-Tab / Multi-User Sync:** Live Supabase Realtime subscriptions with zero-config `BroadcastChannel` local sync fallback.

---

## 📸 Screenshots & Demo Video

- **Live Deployment URL:** _Add Vercel production URL here_
- **Demo Video Walkthrough:** _Add Loom / YouTube walkthrough link here_
- **Screenshots:**
  - _Landing & 1-Click Demo_
  - _Multi-Stop Route Planner & Color-Coded Map_
  - _Smart Expense Modal with Late-Joiner Guard_
  - _End-of-Trip Analytics & UPI QR Settlement_
