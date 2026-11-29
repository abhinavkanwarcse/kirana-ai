# Kirana — Google Play Store Release Materials

> **Note:** Do not publish or submit to Google Play Store without explicit owner review and final device testing of the generated `.aab` / `.apk`.

---

## 1. Store Listing Metadata

- **App Name:** `Kirana`
- **Package Name:** `com.kiranaai.app`
- **Category:** `Business`
- **Target Audience:** Indian kirana shopkeepers, small grocery retailers, and store staff.

### Short Description (68 / 80 characters)
`Smart kirana POS, stock, udhaar ledger & AI assistant in 9 languages.`

### Full Description
**Kirana** is your smart kirana business assistant — designed specifically for Indian grocery stores and local retailers to manage daily billing, inventory, customer credit (*udhaar*), expenses, and profit in one simple app.

**Key Features:**
- **Fast POS & Billing:** Search products, add items with tap-friendly steppers, apply discounts, and record UPI, Cash, or Udhaar bills in seconds.
- **Inventory & Low-Stock Alerts:** Track stock levels, purchase/selling prices, and receive alerts before fast-moving items run out.
- **Customer Khata & Udhaar Ledger:** Keep an accurate, tamper-proof credit ledger for regular customers and record partial or full repayments cleanly.
- **Expenses & Profit Reports:** Separate total sales revenue from cost of goods sold (COGS), operating expenses, gross profit, and estimated net profit.
- **Multilingual Support (9 Languages):** English, हिन्दी, ગુજરાતી, मराठी, বাংলা, தமிழ், తెలుగు, ಕನ್ನಡ, and മലയാളം.
- **Kirana AI Assistant:** Ask natural-language questions about today's sales, low stock, or customer udhaar, with confirmation cards before any inventory or ledger change.
- **Web + Mobile Sync:** Real-time synchronization with the Kirana web dashboard via Supabase.

---

## 2. Release Notes (`v1.0.0`)

- Initial release of **Kirana** for Android.
- Added Home Dashboard, Quick Billing (POS), Products & Inventory, Customers & Udhaar Ledger, Expenses, Profit Reports, Settings, and Kirana AI Assistant.
- Added support for 9 Indian languages and secure Supabase synchronization.

---

## 3. Privacy Policy (Draft)

**Effective Date:** November 2026  
**App Name:** Kirana (`com.kiranaai.app`)

1. **Information We Collect:**
   - **Account Information:** Name and email address used for authentication via Supabase Auth.
   - **Shop Business Data:** Product catalog, stock quantities, sales invoices, customer names/phone numbers, udhaar ledger entries, and shop expenses entered by you.
   - **AI Queries:** Text prompts you explicitly send to the Kirana AI Assistant are processed via our server-side API using Google Gemini to interpret your request.
2. **How We Use Information:**
   - Strictly to provide shop management, billing, inventory tracking, credit ledger, and AI assistant features for your authorized shop.
   - We do **not** sell your business data, show third-party ads, or share customer records with other shops.
3. **Data Isolation & Security:**
   - Data is stored in PostgreSQL on Supabase with Row Level Security (RLS) isolating each shop's records.
   - Authentication tokens are stored locally using encrypted `expo-secure-store`.
4. **Data Deletion:**
   - Shop owners may request account and shop data deletion by contacting the developer.

---

## 4. Google Play Data Safety Summary

| Data Type | Collected | Shared | Purpose |
| --- | --- | --- | --- |
| Name & Email Address | Yes | No | Account authentication & shop membership |
| Financial / Purchase Records (Shop Sales & Udhaar) | Yes | No | App functionality (POS & ledger) |
| In-App Search / AI Text Prompts | Yes (user-initiated) | Processed via Gemini API | AI Assistant responses |
| Device Location / Contacts / Photos | No | No | Not collected |

- **Encryption in Transit:** Yes (HTTPS / TLS for Supabase and Vercel API).
- **Ads:** None.

---

## 5. Building Android APK & AAB with Expo EAS

1. Set your deployed Vercel URL in `apps/mobile/.env`:
   ```env
   EXPO_PUBLIC_API_BASE_URL=https://your-vercel-app.vercel.app
   ```
2. Log in to Expo EAS (run inside `apps/mobile`):
   ```bash
   npx eas login
   ```
3. **Build Test APK** (for direct Android installation):
   ```bash
   npx eas build --platform android --profile preview
   ```
4. **Build Play Store AAB** (for Google Play Console):
   ```bash
   npx eas build --platform android --profile production
   ```

---

## 6. Pre-Release Android Testing Checklist

- [ ] Install preview `.apk` on a physical Android device.
- [ ] Verify app icon on launcher (light/dark wallpaper & circular/squircle masks) and splash screen.
- [ ] Test Sign Up / Login / Session persistence after restarting app.
- [ ] Create a product on mobile → verify it appears on the live Vercel web dashboard.
- [ ] Complete a POS bill on mobile → verify stock decrements on both mobile and web.
- [ ] Record an Udhaar payment → verify `customer_ledger` adds a new repayment row.
- [ ] Test AI Assistant query against the live Vercel `/api/ai/assistant` endpoint.
