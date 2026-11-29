# Kirana AI — Local Development & Setup Guide

Welcome to **Kirana AI** (*Your Smart Kirana Business Assistant*). This guide explains how to run the website and Android mobile app locally.

---

## 1. Project Structure

```text
Kirana/
├── apps/
│   ├── web/            # Next.js 15 App Router website (Tailwind CSS + Lucide icons)
│   └── mobile/         # Expo React Native Android-first app (Expo Router)
├── packages/
│   └── shared/         # Shared TypeScript types, Zod schemas, ₹ math, design tokens, 9-language i18n
├── supabase/           # PostgreSQL schema, RLS policies, and atomic RPC functions
├── stitch-reference/   # Original Google Stitch HTML & design system exports (unchanged)
└── docs/               # Documentation
```

---

## 2. Environment Variables

### Website (`apps/web/.env.local`)
Your Supabase URL and public anon key are already configured in `apps/web/.env.local`.
To enable live Gemini AI responses on `/assistant`, add your Google Gemini API key:

```env
GEMINI_API_KEY=your_google_gemini_api_key_here
```

> **Security Note:** Never prefix `GEMINI_API_KEY` with `NEXT_PUBLIC_`. It is only read on the server inside `/api/ai/assistant`.

### Mobile (`apps/mobile/.env`)
Your Supabase URL and public anon key are already configured in `apps/mobile/.env`.
If testing the AI Assistant on a physical Android phone via Expo Go, add your computer's local Wi-Fi IP:

```env
EXPO_PUBLIC_API_BASE_URL=http://192.168.x.x:3000
```

---

## 3. Running Locally

### Start the Website
From the root `Kirana/` folder:

```bash
npm run dev:web
```

Open [http://localhost:3000](http://localhost:3000) in your browser:
1. Click **Create your shop account** (`/signup`) to register as a shop owner.
2. Complete **Shop Setup** (`/onboarding`) — this automatically creates your shop, owner role, default product/expense categories, and settings in Supabase.
3. Explore **Dashboard**, **Billing / POS**, **Products & Inventory**, **Customers**, **Udhaar**, **Expenses**, **Reports**, **AI Assistant**, and **Settings**.

### Start the Mobile App (Expo Go / Android Emulator)
From the root `Kirana/` folder:

```bash
npm run dev:mobile
```

- Press **`a`** to open in an Android Emulator, or scan the QR code with **Expo Go** on your Android phone.
- Sign in with the same account you created on the website — all products, sales, inventory, and udhaar balances stay synchronized via Supabase.

---

## 4. Database & Security Overview

The PostgreSQL database on Supabase (`khnluoleksdumlmbypru`, `ap-south-1` Mumbai) includes:
- **14 normalized tables** (`profiles`, `shops`, `shop_members`, `shop_settings`, `product_categories`, `products`, `inventory_movements`, `customers`, `sales`, `sale_items`, `payments`, `customer_ledger`, `expense_categories`, `expenses`).
- **Row Level Security (RLS)** on all tables, isolating every shop via `public.is_shop_member(shop_id)`.
- **Atomic RPC functions**:
  - `create_shop_with_owner` — sets up a new shop + default categories.
  - `complete_sale` — idempotent checkout, server-side price lookup, stock validation, and udhaar ledger update.
  - `adjust_product_stock` — prevents negative stock and logs `inventory_movements`.
  - `record_udhaar_payment` — append-only repayment tracking in `customer_ledger`.
