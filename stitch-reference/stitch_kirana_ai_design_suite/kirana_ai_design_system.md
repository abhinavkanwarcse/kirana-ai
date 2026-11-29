---
name: "Kirana AI — Emerald Fintech SaaS"
description: "A warm, high-clarity Indian fintech-inspired SaaS design system for Kirana AI, pairing deep emerald green with crisp off-white surfaces and Manrope/Inter typography."
---

## Overview

Kirana AI is a smart shop management assistant built for Indian kirana store owners and small retailers. The design system balances the trustworthiness and precision of modern Indian fintech SaaS with effortless, everyday practicality for shopkeepers who need fast billing, clear inventory visibility, and approachable AI assistance.

The visual direction is **Corporate / Modern Minimalism** in **Light Mode**: warm off-white canvases (`#F7F9F7`), crisp white elevated cards (`#FFFFFF`), deep emerald primary actions (`#087A50`), and soft mint highlights (`#DDF5E9`). Information hierarchy relies on clean typographic scale, tabular numerals for ₹ currency, generous breathing room, and restrained status badges rather than heavy borders, neon colors, or decorative gradients.

## Colors

The palette anchors on deep emerald green for primary actions and trust, fresh green for positive financial momentum, and soft mint for active navigation and subtle highlights. Surfaces step cleanly from warm off-white canvas to pure white cards.

- **Primary (`#087A50`):** Deep emerald green for primary CTAs, active states, and brand identity.
- **Secondary (`#16A36A`):** Fresh green for positive trends, confirmations, and secondary highlights.
- **Soft Mint (`#DDF5E9`):** Gentle mint container fill for active sidebar pills, selected chips, and AI highlights.
- **Neutral Surfaces:** Warm off-white (`#F7F9F7`) main canvas with pure white (`#FFFFFF`) cards and dark charcoal (`#18231F`) primary ink.
- **Semantic Status:** Emerald/fresh green for healthy stock & profit, warm amber for low-stock & udhaar warnings, and crisp red for out-of-stock & overdue alerts.

```yaml
colors:
  primary: "#087A50"
  on-primary: "#FFFFFF"
  primary-container: "#DDF5E9"
  on-primary-container: "#002112"
  secondary: "#0F7A4F"
  on-secondary: "#FFFFFF"
  secondary-container: "#C0FFD7"
  on-secondary-container: "#002111"
  fresh-green: "#16A36A"
  soft-mint: "#DDF5E9"
  surface: "#E4F5EF"
  on-surface: "#18231F"
  on-surface-variant: "#435048"
  muted-text: "#64726A"
  surface-container-lowest: "#FFFFFF"
  surface-container-low: "#EDF7F3"
  surface-container: "#D9EFE6"
  surface-container-high: "#CBE7DC"
  outline: "#7A8C82"
  outline-variant: "#C2DFD3"
  sidebar: "#053B27"
  on-sidebar: "#FFFFFF"
  sidebar-muted: "#A7F3D0"
  sidebar-hover: "#0A5237"
  success: "#15803D"
  on-success: "#FFFFFF"
  success-container: "#DDF5E9"
  on-success-container: "#003822"
  warning: "#B45309"
  on-warning: "#FFFFFF"
  warning-container: "#FEF3C7"
  on-warning-container: "#78350F"
  error: "#B91C1C"
  on-error: "#FFFFFF"
  error-container: "#FEE2E2"
  on-error-container: "#7F1D1D"
  royal-blue: "#1D4ED8"
  royal-blue-container: "#DBEAFE"
  on-royal-blue-container: "#1E3A8A"
  saffron: "#C2410C"
  saffron-container: "#FFEDD5"
  on-saffron-container: "#7C2D12"
  violet: "#6D28D9"
  violet-container: "#EDE9FE"
  on-violet-container: "#4C1D95"
  teal: "#0F766E"
  teal-container: "#CCFBF1"
  on-teal-container: "#134E4A"
```

## Typography

**Manrope** drives page headings, metric values, and brand wordmarks with geometric warmth and strong legibility for ₹ numbers. **Inter** handles all UI labels, table cells, form inputs, and multilingual-ready body copy. **JetBrains Mono** is reserved for barcodes, SKUs, and invoice IDs.

All currency figures (`₹12,450`), counts, and timestamps use `tabular-nums` so columns align cleanly.

```yaml
typography:
  display-md:
    fontFamily: "Manrope"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.5px
  display-md-mobile:
    fontFamily: "Manrope"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Manrope"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Manrope"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: -0.2px
  headline-sm:
    fontFamily: "Manrope"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Inter"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.3px
  mono-sm:
    fontFamily: "JetBrains Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

Desktop web screens use a persistent left sidebar (`240px` width) paired with a fluid main content area (`12-column` grid with `24px` gutters and `24px`–`32px` page padding) that adapts cleanly from `1440px` and `1280px` down to `768px` tablet. Mobile Android screens (`390px` / `360px`) use a dedicated single-column vertical layout with `16px` horizontal margins, generous touch targets (`min 44px` height), and a fixed `5-item` bottom navigation bar.

A strict `4px` / `8px` spacing scale governs all internal card padding (`16px`–`20px`) and section gaps (`24px`).

```yaml
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  2xl: 32px
  3xl: 48px
```

## Elevation & Depth

Hierarchy is established primarily through **tonal surface contrast** (`#F7F9F7` canvas vs `#FFFFFF` cards) reinforced by subtle `1px` `outline-variant` (`#DAE6DB`) borders and ultra-soft ambient shadows (`0 1px 3px rgba(24, 35, 31, 0.05)`). Heavy drop shadows, glassmorphism blurs, and decorative gradients are avoided so financial data remains crisp and distraction-free.

## Shapes

Cards, modals, and inputs use approachable, modern rounded corners that feel friendly yet structured. Primary buttons and cards share a `12px` (`md`) to `16px` (`lg`) radius, while pills, status badges, and language chips use `full` pill rounding.

```yaml
rounded:
  sm: 6px
  DEFAULT: 10px
  md: 12px
  lg: 16px
  xl: 20px
  full: 9999px
```

## Motion & Micro-interaction

Interactions feel brisk, responsive, and grounded. Button presses, cart quantity steppers, and tab switches settle within `120ms`. Drawers and bottom sheets enter smoothly over `220ms` with a decelerating curve. Nothing loops or animates purely for decoration.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Warm, practical, and respectful — like a sharp, dependable business partner. Avoids tech jargon and buzzwords; mixes natural Indian retail terms (e.g., *Udhaar*, *Kirana*, *UPI*, *Khata*) seamlessly with clear English and Hinglish AI prompts.
- **Capitalisation:** Sentence case for headings, labels, and table headers; concise action verbs on buttons (*Complete Sale*, *Add Product*, *Send Reminder*).
- **Numbers & Currency:** Always format Indian Rupees with `₹` and Indian numbering commas where appropriate (e.g., `₹12,450`, `₹4,850`).
- **Multilingual Readiness:** Button labels, navigation items, and card headers allow flexible width and line-wrapping to accommodate Hindi, Gujarati, Marathi, Bengali, Tamil, Telugu, Kannada, Malayalam, and English scripts without clipping.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
