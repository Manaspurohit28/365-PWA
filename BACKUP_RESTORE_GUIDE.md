# 365 — Backup & Restore Operations Guide

## 1. Overview
Your personal habit records, vocabulary progress, reflections, and settings are designed to be 100% portable and resilient. Even if you switch devices, lose internet connectivity, or migrate away from Supabase, you retain full ownership of your data.

---

## 2. Exporting Backups

### Method A: In-App Versioned JSON Export (Recommended)
1. Open **Settings** (`/settings`) on any device.
2. Tap **Export Complete Backup (JSON)**.
3. A file named `pht-365-backup-YYYY-MM-DD.json` will be downloaded to your device.
4. **Contents of the JSON Backup**:
   - `version`: Backup format version (`1`)
   - `exported_at`: ISO timestamp of export
   - `date_metadata`: Start date (`2026-11-28`), end date (`2027-11-27`), total days (`365`), and user timezone.
   - `daily_entries`: All daily habit logs, completion percentages, study minutes, pages read, workout notes, and reflections.
   - `vocabulary_progress`: All learned vocabulary statuses, spaced repetition review stages, and review history.
   - `profile`: Timezone, theme, and reminder settings.

### Method B: CSV Export for Spreadsheet Analysis
1. Open **Settings** (`/settings`).
2. Tap **Export Records (CSV)**.
3. Opens cleanly in Microsoft Excel, Google Sheets, or Apple Numbers with all habit categories as discrete columns.

### Method C: Independent Supabase Database Dump
If you are hosting your database on Supabase:
> **Important Note on Supabase Free Plan**: The Free plan does **NOT** provide automated daily point-in-time database backups.
To take an independent Postgres physical dump:
```bash
# Export schema and all records using Supabase CLI
npx supabase db dump -f pht_supabase_dump.sql --linked
```
Or use standard PostgreSQL `pg_dump`:
```bash
pg_dump "postgres://postgres:[YOUR-PASSWORD]@[YOUR-HOST]:5432/postgres" > pht_backup.sql
```

---

## 3. Safe Restoration Process

The restore engine in **365** follows strict safety guarantees:
1. **Schema Validation**: The backup is parsed using Zod schemas to ensure there is no file corruption or missing fields.
2. **Duplicate Prevention**: Records are matched by `(user_id, entry_date)`. No duplicate records are ever created.
3. **No Overwriting of Newer Data**: The restore engine compares timestamps (`client_updated_at` / `updated_at`). If the device already has a newer modification made after the backup was created, the local record is preserved and the older backup item is skipped.
4. **Restore Preview & Confirmation**:
   - Total records in backup
   - Number of records to insert
   - Number of records to update
   - Number of records skipped because local data is newer
   - Explicit "Confirm Safe Restore" button required before writing to IndexedDB.

### Steps to Restore:
1. Open **Settings** (`/settings`).
2. Under **Restore from JSON Backup**, select **Choose File** and pick your `pht-365-backup-*.json`.
3. Review the **Backup Preview Card**.
4. Tap **Confirm Safe Restore**.
5. The local IndexedDB is updated immediately, and changes are queued into the outbox to synchronize with Supabase.

---

## 4. Weekly Backup Hygiene
- The app automatically tracks your `last_backup_at` timestamp.
- If more than 7 days have elapsed since your last export, a subtle reminder appears at the top of the **Settings** view.
- We recommend storing a copy in your personal cloud drive (Google Drive, iCloud Drive, or Dropbox) at least once a week.
