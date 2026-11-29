# 365 — Production Deployment Checklist

## 1. Supabase Backend Preparation
- [ ] Create a new project in the Supabase Dashboard.
- [ ] Go to **Project Settings > Authentication** and ensure Email/Password provider is enabled.
- [ ] Run `supabase/migrations/20261128000001_initial_schema.sql` in the **SQL Editor**.
- [ ] Run `supabase/migrations/20261128000002_seed_vocabulary.sql` to populate all 365 vocabulary words.
- [ ] Verify Row Level Security (RLS) is active on `profiles`, `daily_entries`, `vocabulary_progress`, and `sync_metadata`.

## 2. Environment Variables Configuration
In your hosting environment (e.g., Vercel Hobby):
- [ ] Set `NEXT_PUBLIC_SUPABASE_URL` to your project endpoint (e.g., `https://xyzcompany.supabase.co`).
- [ ] Set `NEXT_PUBLIC_SUPABASE_ANON_KEY` to your project's public anon key.
- [ ] Ensure **NO** service-role key is added to client environment variables.

## 3. Vercel Hobby Deployment
- [ ] Connect your private GitHub repository to Vercel.
- [ ] Framework preset: **Next.js**.
- [ ] Build Command: `npm run build` (Turbopack enabled).
- [ ] Output Directory: `.next`.
- [ ] Ensure Node.js version is set to 20.x or 22.x in Project Settings.
- [ ] Deploy and verify HTTPS is enabled (required for PWA service worker and Web App Manifest).

## 4. PWA Installation Verification
- [ ] Open the deployed production URL on an Android device via Chrome. Verify the "Install 365 PWA" prompt appears and the app opens standalone.
- [ ] Open on an iPhone in Safari. Verify **Share > Add to Home Screen** adds the branded icon and opens full-screen without Safari browser chrome.
- [ ] Open DevTools **Application > Service Workers** and verify `/sw.js` is active and controlling pages.
- [ ] Turn on Airplane Mode / offline in DevTools. Verify the app reloads and retains daily entry and vocabulary functionality offline.

## 5. Required User Actions & Secrets
> **Security Reminder**: Do not paste private credentials into chat.
You only need:
1. `NEXT_PUBLIC_SUPABASE_URL` (Found in Supabase: Settings > API)
2. `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Found in Supabase: Settings > API > Project API keys > anon / public)
3. Your Supabase Database Password (kept secret in your password manager for pg_dump/backups).
