# SkillSwap — Peer Skill Exchange & Time-Credit Platform

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![Tests](https://img.shields.io/badge/Vitest-10%20Passing-6E9F18?logo=vitest&logoColor=white)
![Deployed](https://img.shields.io/badge/Vercel-Live-000000?logo=vercel&logoColor=white)

> **Roll Number:** `2601030069`  
> **Live Demo (Vercel):** https://skill-swap-theta-rouge.vercel.app/  
> **Repository:** https://github.com/adii-143/SkillSwap

**SkillSwap** is a responsive peer-to-peer skill exchange platform where students teach what they know, learn what they need, and pay each other in time credits instead of money. Every credit, booking, cancellation, and completion is tracked in a verifiable transaction ledger persisted in `localStorage`.

---

## Features & Modules

### 1. Skill Marketplace (`src/components/MarketplaceView.tsx`)
- **14 pre-seeded skill offers** across 7 categories (`Programming`, `Design`, `Music`, `Languages`, `Math & Science`, `Data & AI`, `Communication`).
- Search by **skill title or mentor**, filter by **category** and **level** (`Beginner`, `Intermediate`, `Advanced`), and sort by **rating** or **credit cost**.
- Displays **Fully Booked** badge with disabled booking when 0 open slots remain, and blocks self-booking.
- Includes **Recommended for You** suggestions and a **Top Mentors Leaderboard**.

### 2. Credit Wallet (`src/components/WalletView.tsx`)
- Every new member starts with **10 credits**.
- Displays current balance, starting credits, total earned, total spent/refunded, and a full transaction ledger (`booking`, `refund`, `earning`) with date, booking ID, and skill details.
- Strict invariant: `Current Balance === Starting Credits + Sum(Ledger Entries)` with a live reconciliation status banner.
- One-click **Export Ledger CSV** download.

### 3. Session Booking (`src/components/BookingModal.tsx`)
- Time slots span the next 7 days (one learner per slot).
- Deducts credits immediately, logs a `-cost` ledger entry, and confirms with a unique Booking ID (`BK-...`).
- Enforces all **5 booking validation blocks**:
  - Not enough credits
  - Slot already taken or in the past
  - Maximum **3 active bookings** per learner
  - Overlapping session times
  - Self-booking your own offer

### 4. My Sessions (`src/components/MySessionsView.tsx`)
- Track all learner bookings with status (`Booked`, `Completed`, `Cancelled`) and toggle between **List View** and **Schedule View**.
- **2-Hour Cancellation Rule** (using real current time):
  - `>= 2 hours` before start: **100% refund**
  - `< 2 hours` before start: **50% refund rounded down** (`Math.floor(cost / 2)`)
- Cancelling reopens the time slot and records a `refund` ledger entry.
- Rate each `Completed` session **once** (1–5 stars + optional feedback), immediately updating the offer's average rating.

### 5. Mentor Desk (`src/components/MentorDeskView.tsx`)
- Publish new skill offers with validated title, description, category, level, duration (`30` or `60` min), credit cost (`1–5`), and at least one future time slot within 7 days.
- View incoming learner bookings sorted chronologically by start time.
- Mark `Booked` sessions as `Completed` **only after its start time** to transfer credits to the mentor's wallet. Cancelled sessions cannot be completed.

### 6. Demo Controls & UX
- **Instant Demo Member Switcher**: Switch between 6 pre-made members from the navbar without login.
- **Persistence**: State automatically persists in `localStorage` across page refreshes.
- **Reset Demo**: Restore initial seed data relative to the current time anytime.
- **Dark / Light Mode** & responsive mobile/desktop layout using **Poppins** typography.

---

## Business Rules Summary

| Rule | Implementation |
| --- | --- |
| Starting Credits | `10` credits per member |
| Session Cost | `1` to `5` credits (`30` or `60` minutes) |
| Active Booking Cap | Max `3` active (`Booked`) sessions per learner |
| Cancellation Refund | `100%` if `>= 2h` before start; `Math.floor(cost / 2)` if `< 2h` |
| Mentor Payout | Credited only when marked `Completed` after start time |
| Rating Limit | `1` rating (`1–5` stars) per `Completed` session |

---

## Tech Stack & Structure

- **Frontend:** React 19, TypeScript, Vite 6
- **UI & Fonts:** `lucide-react`, Google Fonts (`Poppins`, `JetBrains Mono`)
- **Domain Engine:** `src/domain/skillSwapEngine.ts` (single source of truth for all rules & ledger math)
- **Unit Tests:** `vitest` (`src/domain/skillSwapEngine.test.ts` — 10 tests covering all scenarios)

---

## Run Locally

```bash
# 1. Install dependencies
npm install

# 2. Start dev server
npm run dev

# 3. Run unit tests
npm test

# 4. Build for production
npm run build
```

---

## Deployment

### Vercel (Live Production)
The app is deployed publicly on Vercel with SPA routing configured in `vercel.json`:
- **Live URL:** https://skill-swap-theta-rouge.vercel.app/
- **Build Command:** `npm run build`
- **Output Directory:** `dist`

### GitHub Pages (Optional Mirror)
This repository also includes a GitHub Actions workflow at `.github/workflows/deploy.yml` and relative asset configuration (`base: './'` in `vite.config.ts`). To mirror on GitHub Pages, open **Settings -> Pages -> Source: GitHub Actions** in the repository.

---

## Submission Note

- **Live Link:** https://skill-swap-theta-rouge.vercel.app/
- **Source Code:** https://github.com/adii-143/SkillSwap
- **Completed Features:** All 5 core modules, all 5 booking blocks, 2-hour refund logic (`100%` >= 2h, `Math.floor(cost / 2)` < 2h), mentor completion gating, single-rating enforcement, `localStorage` persistence, Reset Demo, CSV export, Recommended offers, Schedule View, Mentor Leaderboard, and Dark Mode.
- **Verification:** `npm test` (10/10 Vitest domain tests passing) and live browser smoke-tested on Vercel across booking, wallet ledger reconciliation, page refresh persistence, and Reset Demo.
- **AI Tools Used:** Antigravity AI coding assistant.
- **Known Limitations:** Uses browser `localStorage` for client-side persistence (no remote multi-device database), ideal for standalone evaluation without login.
