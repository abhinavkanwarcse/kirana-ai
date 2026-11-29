# Kirana AI — Deployment & Handover Summary

---

## 1. Live Links & Project Architecture

- **Live Website (Vercel):** [https://kirana-ai-code-warrior7.vercel.app/](https://kirana-ai-code-warrior7.vercel.app/)
- **GitHub Repository:** [https://github.com/abhinavkanwarcse/kirana-ai](https://github.com/abhinavkanwarcse/kirana-ai) (`main` branch)
- **Supabase Project:** `https://khnluoleksdumlmbypru.supabase.co` (`ap-south-1` Mumbai)
- **Monorepo:** `npm` workspaces (`apps/web`, `apps/mobile`, `packages/shared`)
- **Website (`apps/web`):** Next.js 15 App Router, React 19.3, TypeScript, Tailwind CSS, Lucide React
- **Mobile (`apps/mobile`):** Expo SDK 58, React Native 0.88, Expo Router, `expo-secure-store`
- **AI:** Google Gemini (`@google/genai`) via server-side `/api/ai/assistant` with Zod validation

---

## 2. Environment Variable Reference (No Secrets)

| App | Variable | Scope | Description |
| --- | --- | --- | --- |
| `apps/web` | `NEXT_PUBLIC_SUPABASE_URL` | Public | Supabase project URL |
| `apps/web` | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Supabase anon/publishable key |
| `apps/web` | `GEMINI_API_KEY` | **Server-only** | Google Gemini API key |
| `apps/mobile` | `EXPO_PUBLIC_SUPABASE_URL` | Public | Supabase project URL |
| `apps/mobile` | `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Public | Supabase anon/publishable key |
| `apps/mobile` | `EXPO_PUBLIC_API_BASE_URL` | Public | `https://kirana-ai-code-warrior7.vercel.app` |

---

## 3. Branding & Icon Asset Locations

- **Android Launcher Icon:** `apps/mobile/assets/icon.png` (`1024×1024`)
- **Android Adaptive Foreground:** `apps/mobile/assets/adaptive-icon.png` (`1024×1024`)
- **Mobile Splash Icon:** `apps/mobile/assets/splash-icon.png` (`512×512`, `#053B27` background)
- **Website Favicon & App Icons:** `apps/web/public/favicon.ico`, `apps/web/src/app/icon.png`, `apps/web/src/app/apple-icon.png`
- **PWA Manifest & Icons:** `apps/web/public/manifest.webmanifest`, `apps/web/public/icons/icon-192.png`, `apps/web/public/icons/icon-512.png`
- **App Logo Component:** `apps/web/src/components/KiranaLogo.tsx` using `apps/web/public/images/kirana-app-icon.png`

---

## 4. Supabase Production Auth Reminder

In **Supabase Dashboard → Authentication → URL Configuration → Redirect URLs**, ensure:
- `https://kirana-ai-code-warrior7.vercel.app/**`
is added so email verification and password reset links redirect cleanly to production.

---

## 5. Android EAS Build Commands

Run inside `apps/mobile` (after `npx eas login`):
- **Preview APK (direct Android install):**
  ```bash
  npx eas build --platform android --profile preview
  ```
- **Production AAB (Google Play Store):**
  ```bash
  npx eas build --platform android --profile production
  ```

---

## 6. Verification Results

- **TypeScript (`npm run typecheck`):** Passed across `@kirana/shared`, `@kirana/web`, and `@kirana/mobile`.
- **Production Web Build (`npm run build:web`):** Passed (all 21 routes + middleware).
- **Live Vercel Probe (`https://kirana-ai-code-warrior7.vercel.app`):** Verified `/login`, `/signup`, `/forgot-password`, `/manifest.webmanifest`, `/favicon.ico`, and `/api/ai/assistant` auth guard.
- **Supabase RLS & Security:** All 14 tables have `rls_enabled: true`; `anon` execute revoked on all `SECURITY DEFINER` RPCs.
- **Pending Manual Actions:** Running `npx eas build` on your Expo account to generate the `.apk` / `.aab` binary and testing on a physical Android device.
