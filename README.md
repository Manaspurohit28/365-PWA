# 365 — One Day at a Time

> A calm, fast, mobile-first personal habit tracker and daily vocabulary builder designed for high-discipline execution.

[![Test Status](https://img.shields.io/badge/tests-34%20passed-emerald)](https://github.com)
[![PWA](https://img.shields.io/badge/PWA-installable-blue)](https://github.com)
[![Next.js](https://img.shields.io/badge/Next.js-16%20App%20Router-black)](https://nextjs.org)
[![Offline](https://img.shields.io/badge/Offline-IndexedDB%20%2B%20Dexie-indigo)](https://dexie.org)
[![Supabase](https://img.shields.io/badge/Database-Supabase%20PostgreSQL%20%2B%20RLS-green)](https://supabase.com)

---

## 🎯 Objective & Date Range

- **365-Day Tracking Period**: Exactly 365 daily records/slots from **2026-11-28** through **2027-11-27** inclusive.
  - Day 1: `2026-11-28`
  - Day 365: `2027-11-27`
- **Timezone**: Default `Asia/Kolkata`, fully configurable per user. Timezone adjustments do not shift historical dates.
- **Fair Scoring**: Legitimate rest days, weekends, leaves, and unscheduled workdays are treated as N/A and are never penalized.
- **Private Personal Goals**: Personal discipline (NoFap) is non-judgmental, private, and optional.
- **Cross-Device Sync**: Works on Android, iPhone, and desktop through a shared responsive PWA, backed by Supabase Auth and IndexedDB outbox.

---

## 📱 Core Screens & Navigation

1. **Today (`/`)**:
   - Day number out of 365, local date and weekday.
   - Real-time fair completion percentage.
   - Six habit categories:
     1. **Workout**: Done / Not Done / Rest Day (N/A)
     2. **Diet**: Followed / Partially Followed (50%) / Not Followed
     3. **CAT Study**: Done / Not Done, minutes, section (Quant, DILR, VARC, Mock/Analysis)
     4. **Office / Work**: Completed / Weekend (N/A) / Leave (N/A) / Not Scheduled (N/A)
     5. **Reading**: Done / Not Done, minutes, pages
     6. **Personal Goal**: Maintained / Not Maintained / Prefer Not to Record (N/A)
   - Deterministic Word of the Day with definitions, pronunciation, Hindi meaning, examples, and synonyms.
   - Optional daily reflection and notes.
   - Quick date stepper and calendar day jump.

2. **Calendar (`/calendar`)**:
   - Complete 365-day grid (Days 1 to 365).
   - Visual color-coding: Completed (≥70%), Partial (>0%), Missed past day, Today (unfilled), and Future days.
   - Tap any date to inspect and edit records.
   - Distinguishes unfilled days from missed days; never auto-marks today as missed before midnight.

3. **Vocabulary (`/vocabulary`)**:
   - 365 curated, high-yield English words for CAT VARC, interviews, and professional communication.
   - Search by word, definition, Hindi meaning, or synonyms.
   - Filters: Category, Difficulty level, Learned, Unlearned, and Review Due.
   - Spaced repetition practice mode at 1, 3, 7, 14, and 30 days.

4. **Insights (`/insights`)**:
   - Honest overall completion percentage.
   - Current streak and longest streak (threshold ≥ 60%).
   - Total CAT study hours and section breakdown.
   - Reading volume (total pages and hours).
   - Last 7 days trend chart.
   - Workout and recovery distribution.

5. **Settings (`/settings`)**:
   - Account login / signup for multi-device sync.
   - Timezone configuration.
   - Theme toggle (Light, Dark, System).
   - One-click versioned JSON backup export.
   - One-click CSV export of daily tracking logs.
   - Safe backup restore with validation, duplicate detection, and preservation of newer local edits.
   - Weekly backup export reminder.
   - Sync status indicator and manual "Sync Now" button.

---

## ⚡ Offline-First Architecture & Sync

```
[ UI Actions ] ── instant ──> [ Dexie IndexedDB (Local Table) ]
                                         │
                                   durable queue
                                         ▼
                              [ Outbox Mutations Table ]
                                         │
                              syncEngine (exponential backoff)
                                         │
                                         ▼
                             [ Supabase PostgreSQL + RLS ]
```

1. **Immediate Local Persistence**: Actions are committed to IndexedDB immediately without waiting for network responses.
2. **Durable Outbox**: Mutations are stored with stable, idempotent keys (`entry_{id}`, `vocab_{id}`).
3. **Automatic & Manual Sync**: Sync triggers on app launch, network reconnection, window focus, and manual "Sync Now" tap.
4. **Conflict Resolution**: Server records are updated using `updated_at` comparisons. Remote changes are never allowed to overwrite uncommitted local outbox mutations.
5. **Secure Caching**: The Service Worker caches only the app shell and static assets (`/sw.js`). Supabase API calls and private user data are never cached in shared public HTTP caches.

---

## 🛠️ Local Development Setup

### 1. Prerequisites
- Node.js 18+ (tested on Node 22)
- npm 9+

### 2. Clone and Install
```bash
git clone <your-repo-url>
cd PHT
npm install
```

### 3. Configure Environment Variables
Create a `.env.local` file:
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```
*(Note: If no Supabase credentials are provided, the app runs gracefully in 100% offline-local IndexedDB mode).*

### 4. Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 5. Run Unit and Integration Tests
```bash
npm test
```

### 6. Production Build
```bash
npm run build
```

---

## 🗄️ Supabase Setup & Database Migrations

1. Create a project at [supabase.com](https://supabase.com).
2. Go to **SQL Editor** in your Supabase Dashboard.
3. Run `supabase/migrations/20261128000001_initial_schema.sql`:
   - Creates `profiles`, `vocabulary_words`, `daily_entries`, `vocabulary_progress`, `sync_metadata`.
   - Enables Row Level Security (RLS) on all user-owned tables.
   - Establishes `auth.uid() = user_id` access control policies.
   - Creates triggers for `updated_at` and auto-profile creation on user signup.
4. Run `supabase/migrations/20261128000002_seed_vocabulary.sql`:
   - Seeds all 365 curated vocabulary words assigned to Days 1 through 365.
5. In **Project Settings > API**, copy your **Project URL** and **anon public key** into your `.env.local` or hosting environment variables.

---

## 💾 Independent Database Backups

Because the Supabase Free tier does not include automated daily physical point-in-time recovery, you should export independent backups:
1. **In-App JSON/CSV Export**: Go to **Settings > Export Complete Backup (JSON)**. This contains all entries, notes, vocabulary progress, and profile preferences in portable JSON.
2. **Supabase CLI pg_dump (Direct Postgres Export)**:
   ```bash
   npx supabase db dump -f supabase_backup.sql --linked
   ```
3. Store backup files in your personal cloud storage (Google Drive, Dropbox, or encrypted cold storage).

---

## 📲 PWA Installation Guide

### Android (Chrome / Brave / Edge)
1. Navigate to the app URL in Google Chrome.
2. Tap the in-app **Install** banner or tap Chrome's three dots menu (`⋮`) and select **Install app** (or **Add to Home screen**).
3. The app will launch in standalone mode with full offline functionality.

### iPhone / iPad (Safari)
1. Open the app URL in **Safari**.
2. Tap the **Share** button (box with an arrow pointing up) at the bottom.
3. Scroll down and tap **Add to Home Screen**.
4. Tap **Add** in the upper-right corner.
5. Launch 365 from your home screen.

---

## 🧪 Test Report Summary

All 34 automated unit, integration, and security tests run via Vitest:
- `tests/date-utils.test.ts`: Date math, 365-day boundaries, leap-year safety, and Asia/Kolkata formatting (7 tests, Passed).
- `tests/completion.test.ts`: Fair rest-day & N/A non-penalization, partial credit, and streak calculations (5 tests, Passed).
- `tests/vocabulary.test.ts`: 365 unique words, deterministic date mapping, and spaced repetition intervals (7 tests, Passed).
- `tests/database-dexie-sync.test.ts`: Immediate IndexedDB writes, outbox queuing, and duplicate prevention (4 tests, Passed).
- `tests/backup-restore.test.ts`: Full JSON and CSV exports, preview validation, and conflict-safe restoration (4 tests, Passed).
- `tests/pwa-manifest-sw.test.ts`: Manifest validity, icons, and service worker security (3 tests, Passed).
- `tests/rls-sql.test.ts`: Row Level Security verification on all user tables (4 tests, Passed).
