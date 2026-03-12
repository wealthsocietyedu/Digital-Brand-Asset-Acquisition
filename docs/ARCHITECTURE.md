# BrandBridge — Architecture

## Overview

BrandBridge is a marketplace for buying and selling creator brands, digital audience assets, newsletters, and media businesses. It is built as a production-minded MVP using Next.js 15, Supabase, and Tailwind CSS.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS + shadcn/ui |
| Database | Supabase (Postgres) |
| Auth | Supabase Auth |
| Storage | Supabase Storage |
| Email | Resend |
| Deployment | Vercel |
| Payments | Stripe (prepared, not yet wired) |

---

## Folder Structure

```
app/
  (marketing)/          Public marketing site + listing browse
  (auth)/               Login + register pages
  (dashboard)/          Protected dashboards per role
    buyer/
    seller/
    admin/
  api/                  API route handlers
  layout.tsx            Root layout (ThemeProvider)

components/
  ui/                   shadcn/ui primitives
  shared/               Navbar, Footer, DashboardSidebar, ThemeProvider
  listings/             ListingCard, ListingStatusBadge
  offers/               Offer components (to be built)
  messages/             Message thread components (to be built)

lib/
  supabase/
    client.ts           Browser Supabase client
    server.ts           Server Supabase client
    middleware.ts       Session refresh for middleware
  validations/          Zod schemas (single source of truth for input shapes)
    listing.ts
    offer.ts
    message.ts
    user.ts
    dispute.ts
  actions/              Server Actions
    auth.ts
    listings.ts
    offers.ts
    messages.ts
    audit.ts
  email/
    resend.ts           Resend email client + templates
  utils.ts              Shared utilities (cn, formatPrice, etc.)

types/
  database.ts           Hand-authored Supabase types (replace with generated)

supabase/
  migrations/
    0001_initial_schema.sql
    0002_storage_buckets.sql

middleware.ts           Auth + role-based route protection

docs/
  ARCHITECTURE.md       This file
```

---

## Database Schema

### Tables

| Table | Description |
|---|---|
| `profiles` | Extends `auth.users`. Stores role, display name, trust score |
| `listings` | Asset listings with status machine, metrics (jsonb), proof URLs |
| `offers` | Buyer offers on listings with status machine |
| `transactions` | Created when an offer is accepted. Stripe fields prepared |
| `transfer_checklist_items` | Per-transaction transfer steps for buyer/seller/admin |
| `conversations` | One per buyer-seller-listing combination |
| `messages` | Individual messages within a conversation |
| `favorites` | User saved listings |
| `disputes` | Raised against transactions, resolved by admins |
| `audit_logs` | Append-only activity log |

### Status Machines

**Listing:**
`draft` → `pending_review` → `active` | `rejected` → `sold` | `archived`

**Offer:**
`pending` → `accepted` | `rejected` | `countered` | `withdrawn` | `expired`

**Transaction:**
`initiated` → `in_transfer` → `completed` | `disputed` | `cancelled`

---

## Auth & Authorization

### Session Management
- Supabase SSR handles session cookies via `@supabase/ssr`
- `middleware.ts` refreshes the session on every request
- `lib/supabase/server.ts` is used in all Server Components and Server Actions
- `lib/supabase/client.ts` is used only in Client Components

### Role-Based Access
- Roles are stored in `profiles.role` (enum: buyer | seller | admin)
- `middleware.ts` enforces path-level role protection
- Server Actions re-verify role before every mutation
- Supabase RLS enforces data-level access as a second layer

### Route Protection Map
| Path prefix | Required role |
|---|---|
| `/buyer/*` | buyer, admin |
| `/seller/*` | seller, admin |
| `/admin/*` | admin only |

---

## Key Design Decisions

### Payments
Stripe is not wired yet. The `transactions` table has `stripe_payment_intent_id` and `stripe_transfer_id` columns ready. When Stripe is added:
1. Add `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET` to env
2. Create `app/api/webhooks/stripe/route.ts` to handle payment events
3. Update `respondToOffer` in `lib/actions/offers.ts` to create a PaymentIntent on acceptance

### Zod Schemas
All input validation lives in `lib/validations/`. These are the single source of truth — used by both react-hook-form (client) and server actions (server).

### Audit Logs
Every meaningful state change writes to `audit_logs`. The `writeAuditLog()` utility in `lib/actions/audit.ts` is intentionally silent-fail — audit failures must never break user flows.

### Proof Uploads
Sellers upload proof to the `listing-proofs` Supabase Storage bucket. Files are namespaced by `{user_id}/{filename}`. Signed URLs are used for access — the bucket is not public.

---

## Environment Variables

See `.env.example` for a full list. Required for local dev:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `RESEND_API_KEY`
- `EMAIL_FROM`
- `NEXT_PUBLIC_APP_URL`

---

## Running Locally

```bash
npm install
cp .env.example .env.local
# fill in .env.local with real values

# Apply migrations to your Supabase project
# (via Supabase CLI or dashboard SQL editor)

npm run dev
```

---

## Open Questions / Risks

| Item | Notes |
|---|---|
| Supabase types | Currently hand-authored. Run `supabase gen types typescript --project-id <id> > types/database.ts` once credentials are available |
| Stripe | Not wired. Add when ready using the prepared DB columns |
| Real-time messaging | Currently server-rendered. Add Supabase Realtime subscriptions for live updates |
| File upload UI | Proof upload component needs to be built using Supabase Storage client |
| Transfer checklist seeding | Checklist items need a seeding mechanism (trigger or server action) when a transaction is created |
| Admin user creation | First admin must be created manually via Supabase dashboard by setting `role = 'admin'` in the profiles table |
