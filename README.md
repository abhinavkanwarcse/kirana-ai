# Kirana AI — Your Smart Kirana Business Assistant

An AI-powered shop management platform built for Indian kirana stores and small retailers, featuring a responsive **Next.js** web app, an Android-first **Expo React Native** mobile app, a shared **Supabase** PostgreSQL backend, and a multilingual **Google Gemini** assistant.

---

## Architecture

```text
Kirana/
├── apps/
│   ├── web/                # Next.js 15 App Router (TypeScript, Tailwind CSS, Lucide React)
│   └── mobile/             # Expo SDK 58 + Expo Router (Android-first React Native)
├── packages/
│   └── shared/             # Shared types, Zod schemas, ₹ arithmetic, design tokens, 9-language i18n
├── supabase/               # PostgreSQL schema, RLS policies, and atomic RPC functions
├── stitch-reference/       # Original Google Stitch HTML & design system exports
└── docs/                   # Setup and deployment documentation
```

---

## Tech Stack

- **Website**: Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Lucide React
- **Mobile**: Expo SDK 58, React Native 0.88, Expo Router, `expo-secure-store`, Lucide React Native
- **Backend & Database**: Supabase (PostgreSQL, Auth, Row Level Security, Atomic RPCs)
- **AI**: Google Gemini API (`@google/genai`) via server-side `/api/ai/assistant` with Zod validation & confirmation cards
- **Multilingual**: 9 Indian languages — English, Hindi, Gujarati, Marathi, Bengali, Tamil, Telugu, Kannada, Malayalam

---

## Core Modules

- **Dashboard**: Live today's sales, orders, expenses, gross & estimated net profit, 7-day chart, low-stock alerts, top products, and udhaar receivable.
- **Billing & POS**: Barcode/name search, category filters, cart steppers, discounts/tax, UPI/Cash/Udhaar checkout, idempotent `complete_sale` RPC, printable invoice, and sales history.
- **Products & Inventory**: CRUD, low-stock thresholds, atomic `adjust_product_stock` RPC (prevents negative stock), and immutable `inventory_movements` history.
- **Customers & Udhaar Ledger**: Customer profiles, purchase history, and append-only `customer_ledger` with `record_udhaar_payment` RPC.
- **Expenses & Reports**: Expense tracking and financial reports clearly separating Revenue, COGS, Gross Profit, Expenses, and Estimated Net Profit.
- **AI Assistant**: Natural-language queries and confirmation-gated inventory/udhaar actions with selectable Gemini models.

---

## Local Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables

**Website (`apps/web/.env.local`)**:
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
GEMINI_API_KEY=your-google-gemini-api-key
```

**Mobile (`apps/mobile/.env`)**:
```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
EXPO_PUBLIC_API_BASE_URL=http://localhost:3000
```

> Never commit `.env` or `.env.local` files, and never expose `GEMINI_API_KEY` or the Supabase `service_role` key to client code.

### 3. Run Locally
- **Website**: `npm run dev:web` → `http://localhost:3000`
- **Mobile**: `npm run dev:mobile` → Open in Expo Go or Android Emulator
- **Typecheck**: `npm run typecheck`
- **Production Web Build**: `npm run build:web`

---

## Supabase Configuration

SQL migrations live in [`supabase/`](supabase/):
1. `001_schema.sql` — 14 normalized tables with `NUMERIC(12,2)` money precision and `purchase_price_snapshot` on `sale_items`.
2. `002_rls.sql` — Row Level Security isolating every shop via `public.is_shop_member(shop_id)`.
3. `003_functions.sql` — Auth profile trigger and atomic RPCs (`create_shop_with_owner`, `complete_sale`, `adjust_product_stock`, `record_udhaar_payment`).
