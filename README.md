# BiteLog — Chat-First Macro & Calorie Tracker

An iPhone-first, installable PWA tailored for conversational Indian meal logging and high-protein lacto-vegetarian + egg macro tracking, backed by **Cloudflare Workers (Static Assets)** and **Cloudflare D1 Cloud Sync**.

## Stack
- **Frontend:** Vite + React (TypeScript) + Tailwind CSS
- **Backend:** Cloudflare Worker (`worker/index.ts`) using native Web Crypto API (`PBKDF2` SHA-256 + `HMAC-SHA256` JWTs — zero Node-only dependencies)
- **Database:** Cloudflare D1 (`bitelog-db`, SQLite at the edge)
- **Offline Cache:** `localStorage` immediate cache (0ms logging) with automatic debounced cloud sync (`1.5s`) and first-time local → cloud migration

---

## Features
- **Smart Indian Meal Parser:** Multi-item splitting (`,`, `+`, `&`, `and`, `with`), regional spelling normalizer (`pulav`/`palav` → `pulao`, `biriyani`/`briyani` → `biryani`, `chapathi` → `chapati`, `daal` → `dal`, `sambhar` → `sambar`, `idly` → `idli`, `parota` → `parotta`, `omlette` → `omelette`, `uppittu`/`sajjige` → `upma`, `avalakki` → `poha`, `meal maker` → `soya`), longest-phrase-first word-boundary matching, quantities & fractions, inline custom macros (`biriyani 480 kcal 16p 60c 15f`), and live horizontal autocomplete preserving typed quantities.
- **167 Indian Foods & 32 High-Protein Recipes:** Searchable directory across 7 categories + 32 curated recipes (8 per meal slot) with bespoke inline SVG illustrations, step-by-step bottom sheets, and 1-tap `+ Log Meal`.
- **Interactive Chat Receipts:** Two-line mobile-friendly item rows, 1-tap **Swap**, **Edit**, `-0.5x` / `+0.5x` scaling, `★ Save Preset`, and `+ Teach BiteLog` for unknown dishes.
- **User Auth & Cloud Sync:** Account modal (**Sign In** / **Create Account** / **Sign Out**), automatic migration of existing local data on first sign-in, sync on app visibility change, and live header status badge (`Synced`, `Syncing`, `Offline`, or `Local`).
- **Targets & Progress:** Default `2,100 kcal · 160g P · 215g C · 65g F` with Mifflin-St Jeor BMR/TDEE cut calculator (`185 cm`, `106 kg → 98 kg`), Weight Goal tracker, Creatine & Water trackers, 7-day SVG adherence chart, and JSON Export/Import.
- **Huemint Theme:** Crisp light mode (default: `#F6F9FC` / `#FFFFFF` / `#EDF1F6` with `#393838` charcoal ink and `#F5531B` vermilion accents) and warm charcoal dark mode toggle (`#212020` / `#2C2B2B` / `#393838`).

---

## Cloudflare D1 & Worker Setup

### 1. Apply the D1 Database Schema
Run this command from the project root to create the `users` and `user_state` tables on your remote D1 database (`bitelog-db`):

```bash
npx wrangler d1 execute bitelog-db --remote --file=./schema.sql
```

*(For local testing with Wrangler's local D1 emulator, use `--local` instead of `--remote`.)*

### 2. Configure `JWT_SECRET`
Set a strong random secret in **Cloudflare Worker Variables & Secrets** before deploying or using auth:

- **Via CLI:**
  ```bash
  npx wrangler secret put JWT_SECRET
  ```
- **Via Cloudflare Dashboard:**
  1. Open **Workers & Pages** → select **`bitelog`**.
  2. Go to **Settings** → **Variables and Secrets**.
  3. Add an encrypted **Secret** named `JWT_SECRET` (e.g., a 32+ byte random string generated with `openssl rand -base64 32`).

### 3. Build & Deploy
```bash
npm install
npm run deploy
```

`npm run deploy` runs `tsc -b && vite build && wrangler deploy`, deploying both the built Vite static assets (`./dist`) and the `/api/*` Worker backend (`worker/index.ts`) together.

---

## API Routes (`worker/index.ts`)
| Method | Route | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Create user account (PBKDF2 SHA-256, 100k iterations, 16-byte random salt) & return JWT |
| `POST` | `/api/auth/login` | Verify credentials & return JWT |
| `GET` | `/api/auth/me` | Validate `Authorization: Bearer <token>` & return authenticated user |
| `GET` | `/api/sync` | Fetch `{ payload, updatedAt }` from D1 `user_state` |
| `PUT` | `/api/sync` | Upsert `{ payload, updatedAt }` into D1 `user_state` |

All non-`/api/*` requests are served via `env.ASSETS.fetch(request)` with SPA fallback.

---

## Local Development
```bash
# Frontend only (localStorage mode)
npm run dev

# Full-stack with local Worker & D1 emulation
npm run build
npx wrangler dev
```
