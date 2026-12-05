"use client";

import { useEffect, useState, useRef } from "react";
import { repository } from "@/lib/db/repository";
import { backupService, RestorePreview } from "@/lib/backup";
import { syncEngine } from "@/lib/db/sync-engine";
import { useAuth } from "@/context/AuthContext";
import { Profile, SyncState } from "@/types";
import { DEFAULT_TIMEZONE, START_DATE } from "@/lib/constants";
import { getEndDate } from "@/lib/date-utils";
import {
  Settings,
  Download,
  User,
  RefreshCw,
  AlertTriangle,
  LogOut,
  FileText,
} from "lucide-react";
import { clsx } from "clsx";

const COMMON_TIMEZONES = [
  "Asia/Kolkata",
  "UTC",
  "America/New_York",
  "America/Los_Angeles",
  "Europe/London",
  "Asia/Dubai",
  "Asia/Singapore",
  "Australia/Sydney",
];

export function SettingsView() {
  const { user, signIn, signUp, signOut } = useAuth();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [theme, setTheme] = useState<"light" | "dark" | "system">("light");
  const [timezone, setTimezone] = useState<string>(DEFAULT_TIMEZONE);
  const [startDate, setStartDate] = useState<string>(START_DATE);

  // Auth form state
  const [authEmail, setAuthEmail] = useState<string>("");
  const [authPassword, setAuthPassword] = useState<string>("");
  const [isSignUpMode, setIsSignUpMode] = useState<boolean>(false);
  const [authLoading, setAuthLoading] = useState<boolean>(false);
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  // Backup & Restore
  const [restorePreview, setRestorePreview] = useState<RestorePreview | null>(
    null
  );
  const [rawRestoreJson, setRawRestoreJson] = useState<string>("");
  const [restoreStatus, setRestoreStatus] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync state
  const [syncState, setSyncState] = useState<SyncState>("synced");
  const [lastSyncText, setLastSyncText] = useState<string>("Never");

  useEffect(() => {
    let mounted = true;
    repository.getProfile().then((p) => {
      if (!mounted) return;
      if (p) {
        setProfile(p);
        setTheme(p.theme || "light");
        setTimezone(p.timezone || DEFAULT_TIMEZONE);
        setStartDate(p.start_date || START_DATE);
      }
    });

    const unsub = syncEngine.subscribe((st, details) => {
      if (!mounted) return;
      setSyncState(st);
      if (details?.lastSyncedAt) {
        const d = new Date(details.lastSyncedAt);
        setLastSyncText(
          d.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })
        );
      }
    });

    return () => {
      mounted = false;
      unsub();
    };
  }, []);

  const handleSaveProfileSettings = async (updates: Partial<Profile>) => {
    const updated = await repository.saveProfile(updates);
    setProfile(updated);

    if (updates.theme) {
      if (updates.theme === "dark") {
        document.documentElement.classList.add("dark");
      } else if (updates.theme === "light") {
        document.documentElement.classList.remove("dark");
      } else {
        const prefersDark = window.matchMedia(
          "(prefers-color-scheme: dark)"
        ).matches;
        document.documentElement.classList.toggle("dark", prefersDark);
      }
    }
  };

  const handleExportJSON = async () => {
    setIsExporting(true);
    try {
      const jsonStr = await backupService.exportJSON();
      const blob = new Blob([jsonStr], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `pht-365-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setRestoreStatus("JSON backup exported successfully.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportCSV = async () => {
    setIsExporting(true);
    try {
      const csvStr = await backupService.exportCSV();
      const blob = new Blob([csvStr], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `pht-365-records-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      setRestoreStatus("Daily records CSV exported successfully.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const text = event.target?.result as string;
      setRawRestoreJson(text);
      const preview = await backupService.previewRestore(text);
      setRestorePreview(preview);
    };
    reader.readAsText(file);
  };

  const handleConfirmRestore = async () => {
    if (!rawRestoreJson) return;
    try {
      const result = await backupService.executeRestore(rawRestoreJson);
      setRestoreStatus(
        `Restore complete: ${result.restoredEntries} entries updated/restored (${result.skippedEntries} skipped because local version was newer).`
      );
      setRestorePreview(null);
      setRawRestoreJson("");
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (err: any) {
      setRestoreStatus(`Restore error: ${err.message}`);
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthMessage(null);
    setAuthLoading(true);

    try {
      if (isSignUpMode) {
        const { error, requiresEmailConfirmation } = await signUp(
          authEmail,
          authPassword
        );
        if (error) throw error;
        if (requiresEmailConfirmation) {
          setAuthMessage(
            "Account created! Please check your email to confirm registration."
          );
        } else {
          setAuthMessage("Account created and logged in!");
        }
      } else {
        const { error } = await signIn(authEmail, authPassword);
        if (error) throw error;
        setAuthMessage(
          "Logged in successfully! Data will sync across devices."
        );
      }
      setAuthPassword("");
    } catch (err: any) {
      setAuthError(err.message || "Authentication failed");
    } finally {
      setAuthLoading(false);
    }
  };

  const isReminderDue = backupService.isBackupReminderDue(
    profile?.last_backup_at
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <section className="rounded-2xl border border-[#E6E4DD] bg-white p-5 sm:p-6 shadow-xs dark:border-[#2A2B30] dark:bg-[#18191C]">
        <div className="flex items-center gap-2">
          <Settings className="h-5 w-5 text-[#3B6E8C] dark:text-[#5B93B5]" />
          <h2 className="text-xl font-semibold tracking-tight text-[#1C1C1E] dark:text-[#F2F2F7]">
            Settings &amp; Data
          </h2>
        </div>
        <p className="text-xs text-[#6E6D68] dark:text-[#98989F] mt-1">
          Device synchronization, reliable backups, timezone preferences, and appearance.
        </p>
      </section>

      {/* Weekly Backup Reminder Banner */}
      {isReminderDue && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#E5B87E] bg-[#FDF4E7] p-4 text-xs dark:border-[#6B481B] dark:bg-[#291E11]">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 text-[#B87324] dark:text-[#D9913B] shrink-0" />
            <div>
              <p className="font-semibold text-[#6B4212] dark:text-[#E5B87E]">
                Weekly Backup Recommended
              </p>
              <p className="text-[#8A5618] dark:text-[#D9913B]">
                You have not exported a backup in the last 7 days. Always keep an independent copy.
              </p>
            </div>
          </div>
          <button
            onClick={handleExportJSON}
            className="min-h-[36px] rounded-xl bg-[#B87324] px-3.5 py-1.5 font-semibold text-white hover:opacity-90 shrink-0 dark:bg-[#D9913B] dark:text-[#111214]"
          >
            Export Now
          </button>
        </div>
      )}

      {/* Cloud Account & Cross-Device Sync */}
      <section className="rounded-2xl border border-[#E6E4DD] bg-white p-5 sm:p-6 shadow-xs dark:border-[#2A2B30] dark:bg-[#18191C]">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <User className="h-5 w-5 text-[#6E6D68] dark:text-[#98989F]" />
            <h3 className="text-sm font-semibold text-[#1C1C1E] dark:text-[#F2F2F7]">
              Account &amp; Synchronization
            </h3>
          </div>
          <button
            onClick={() => syncEngine.triggerSync()}
            disabled={syncState === "syncing"}
            className="min-h-[34px] inline-flex items-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-1 text-xs font-medium text-[#1C1C1E] hover:bg-[#F2F0EA] dark:border-[#2A2B30] dark:bg-[#111214] dark:text-[#F2F2F7]"
          >
            <RefreshCw
              className={clsx(
                "h-3 w-3",
                syncState === "syncing" && "animate-spin"
              )}
            />
            Sync Now
          </button>
        </div>

        {user ? (
          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between p-3.5 rounded-xl bg-[#FAF9F6] border border-[#E6E4DD]/80 dark:bg-[#111214] dark:border-[#2A2B30]">
              <div>
                <p className="font-semibold text-[#1C1C1E] dark:text-[#F2F2F7]">
                  {user.email}
                </p>
                <p className="text-[#6E6D68] dark:text-[#98989F] mt-0.5">
                  Last synced: {lastSyncText} &bull; Status: {syncState}
                </p>
              </div>
              <button
                onClick={signOut}
                className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl border border-[#F0D1D1] bg-[#FBEEEE] px-3 py-1.5 text-xs font-semibold text-[#B84444] hover:opacity-90 dark:border-[#422020] dark:bg-[#291414] dark:text-[#D96666]"
              >
                <LogOut className="h-3.5 w-3.5" /> Sign Out
              </button>
            </div>
            <p className="text-[11px] text-[#6E6D68] dark:text-[#98989F]">
              Your entries are protected by Row Level Security and automatically synced across phone, tablet, and laptop.
            </p>
          </div>
        ) : (
          <div>
            <p className="text-xs text-[#6E6D68] dark:text-[#98989F] mb-4">
              Sign in to keep your daily records synchronized across your Android phone, iPhone, and computer.
            </p>

            <form
              onSubmit={handleAuthSubmit}
              className="space-y-3 max-w-sm text-xs"
            >
              <div>
                <label className="font-medium text-[#1C1C1E] dark:text-[#E5E5EA] block mb-1">
                  Email
                </label>
                <input
                  type="email"
                  required
                  placeholder="your.email@example.com"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  className="w-full min-h-[38px] rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-2 text-xs text-[#1C1C1E] focus:border-[#3B6E8C] focus:bg-white focus:outline-none dark:border-[#2A2B30] dark:bg-[#111214] dark:text-[#F2F2F7]"
                />
              </div>

              <div>
                <label className="font-medium text-[#1C1C1E] dark:text-[#E5E5EA] block mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="••••••••"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  className="w-full min-h-[38px] rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-2 text-xs text-[#1C1C1E] focus:border-[#3B6E8C] focus:bg-white focus:outline-none dark:border-[#2A2B30] dark:bg-[#111214] dark:text-[#F2F2F7]"
                />
              </div>

              {authError && (
                <p className="text-xs text-[#B84444] dark:text-[#D96666] font-medium">
                  {authError}
                </p>
              )}
              {authMessage && (
                <p className="text-xs text-[#2E7D5B] dark:text-[#3E9C73] font-medium">
                  {authMessage}
                </p>
              )}

              <div className="flex items-center gap-3 pt-1">
                <button
                  type="submit"
                  disabled={authLoading}
                  className="min-h-[38px] rounded-xl bg-[#1C1C1E] px-4 py-2 font-semibold text-white hover:opacity-90 disabled:opacity-50 dark:bg-[#F2F2F7] dark:text-[#111214]"
                >
                  {authLoading
                    ? "Processing..."
                    : isSignUpMode
                    ? "Create Account"
                    : "Sign In"}
                </button>
                <button
                  type="button"
                  onClick={() => setIsSignUpMode(!isSignUpMode)}
                  className="text-xs text-[#6E6D68] hover:text-[#1C1C1E] dark:text-[#98989F] dark:hover:text-[#F2F2F7] underline"
                >
                  {isSignUpMode
                    ? "Already have an account? Sign in"
                    : "Need an account? Sign up"}
                </button>
              </div>
            </form>
          </div>
        )}
      </section>

      {/* Preferences: Timezone & Theme */}
      <section className="rounded-2xl border border-[#E6E4DD] bg-white p-5 sm:p-6 shadow-xs dark:border-[#2A2B30] dark:bg-[#18191C] space-y-4">
        <h3 className="text-sm font-semibold text-[#1C1C1E] dark:text-[#F2F2F7]">
          Preferences &amp; Timezone
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="font-medium text-[#1C1C1E] dark:text-[#E5E5EA] block mb-1.5">
              Tracking Timezone
            </label>
            <select
              value={timezone}
              onChange={(e) => {
                const tz = e.target.value;
                setTimezone(tz);
                handleSaveProfileSettings({ timezone: tz });
              }}
              className="w-full min-h-[38px] rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-2 text-xs text-[#1C1C1E] focus:border-[#3B6E8C] focus:outline-none dark:border-[#2A2B30] dark:bg-[#111214] dark:text-[#F2F2F7]"
            >
              {COMMON_TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-[#8E8D87] dark:text-[#6E6D75] mt-1.5">
              Timezone changes do not alter historical entry dates.
            </p>
          </div>

          <div>
            <label className="font-medium text-[#1C1C1E] dark:text-[#E5E5EA] block mb-1.5">
              Theme Mode
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(["light", "dark", "system"] as const).map((th) => (
                <button
                  key={th}
                  onClick={() => {
                    setTheme(th);
                    handleSaveProfileSettings({ theme: th });
                  }}
                  className={clsx(
                    "min-h-[38px] py-2 px-1 text-xs font-semibold rounded-xl border capitalize transition",
                    theme === th
                      ? "bg-[#1C1C1E] text-white border-[#1C1C1E] dark:bg-[#F2F2F7] dark:text-[#111214] dark:border-[#F2F2F7]"
                      : "border-[#E6E4DD] bg-[#FAF9F6] text-[#6E6D68] hover:text-[#1C1C1E] dark:border-[#2A2B30] dark:bg-[#111214] dark:text-[#98989F]"
                  )}
                >
                  {th}
                </button>
              ))}
            </div>
          </div>

          <div className="sm:col-span-2 pt-2 border-t border-[#F2F0EA] dark:border-[#222327]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-1.5">
              <label
                htmlFor="custom-start-date"
                className="font-medium text-[#1C1C1E] dark:text-[#E5E5EA]"
              >
                365-Day Custom Start Date
              </label>
              {startDate !== START_DATE && (
                <button
                  type="button"
                  onClick={() => {
                    setStartDate(START_DATE);
                    handleSaveProfileSettings({ start_date: START_DATE });
                  }}
                  className="text-[11px] font-medium text-[#3B6E8C] hover:underline dark:text-[#5B93B5] self-start sm:self-auto"
                >
                  Reset to default ({START_DATE})
                </button>
              )}
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <input
                id="custom-start-date"
                type="date"
                value={startDate}
                onChange={(e) => {
                  const val = e.target.value;
                  if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
                    setStartDate(val);
                    handleSaveProfileSettings({ start_date: val });
                  }
                }}
                className="min-h-[38px] rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-2 text-xs font-mono text-[#1C1C1E] focus:border-[#3B6E8C] focus:outline-none dark:border-[#2A2B30] dark:bg-[#111214] dark:text-[#F2F2F7]"
              />
              <span className="text-[11px] text-[#6E6D68] dark:text-[#98989F] tabular-nums">
                Active 365-day window: <strong className="text-[#1C1C1E] dark:text-[#F2F2F7]">{startDate}</strong> &rarr;{" "}
                <strong className="text-[#1C1C1E] dark:text-[#F2F2F7]">{getEndDate(startDate)}</strong>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Backup, Export & Restore */}
      <section className="rounded-2xl border border-[#E6E4DD] bg-white p-5 sm:p-6 shadow-xs dark:border-[#2A2B30] dark:bg-[#18191C] space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-[#1C1C1E] dark:text-[#F2F2F7]">
            Backup &amp; Data Portability
          </h3>
          <p className="text-xs text-[#6E6D68] dark:text-[#98989F] mt-1">
            Export your entire habit history, vocabulary progress, and notes as JSON or CSV.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={handleExportJSON}
            disabled={isExporting}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-4 py-2 text-xs font-semibold text-[#1C1C1E] hover:bg-[#F2F0EA] transition dark:border-[#2A2B30] dark:bg-[#111214] dark:text-[#F2F2F7]"
          >
            <Download className="h-4 w-4" /> Export Complete Backup (JSON)
          </button>

          <button
            onClick={handleExportCSV}
            disabled={isExporting}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-4 py-2 text-xs font-semibold text-[#1C1C1E] hover:bg-[#F2F0EA] transition dark:border-[#2A2B30] dark:bg-[#111214] dark:text-[#F2F2F7]"
          >
            <FileText className="h-4 w-4" /> Export Records (CSV)
          </button>
        </div>

        {profile?.last_backup_at && (
          <p className="text-[11px] text-[#8E8D87] dark:text-[#6E6D75] font-mono">
            Last successful backup:{" "}
            {new Date(profile.last_backup_at).toLocaleString()}
          </p>
        )}

        {/* Restore Section */}
        <div className="pt-4 border-t border-[#F2F0EA] dark:border-[#222327] space-y-3">
          <h4 className="text-xs font-semibold text-[#1C1C1E] dark:text-[#E5E5EA]">
            Restore from JSON Backup
          </h4>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileSelect}
            className="text-xs text-[#6E6D68] file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-[#1C1C1E] file:text-white dark:file:bg-[#F2F2F7] dark:file:text-[#111214] hover:file:opacity-90"
          />

          {restoreStatus && (
            <p className="text-xs font-medium text-[#2E7D5B] dark:text-[#3E9C73]">
              {restoreStatus}
            </p>
          )}

          {restorePreview && (
            <div className="rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] p-4 dark:border-[#2A2B30] dark:bg-[#111214] text-xs space-y-2">
              <div className="flex items-center justify-between font-semibold">
                <span>Backup Preview (v{restorePreview.version})</span>
                <span className="text-[#6E6D68]">
                  Exported:{" "}
                  {new Date(restorePreview.exportedAt).toLocaleDateString()}
                </span>
              </div>

              {!restorePreview.valid ? (
                <div className="text-[#B84444] dark:text-[#D96666] space-y-1">
                  <p className="font-semibold">Validation Errors:</p>
                  {restorePreview.errors.map((err, i) => (
                    <p key={i}>&bull; {err}</p>
                  ))}
                </div>
              ) : (
                <div className="space-y-1 text-[#1C1C1E] dark:text-[#E5E5EA]">
                  <p>
                    &bull; Total records in backup:{" "}
                    {restorePreview.totalEntriesInBackup}
                  </p>
                  <p>
                    &bull; New records to add: {restorePreview.entriesToInsert}
                  </p>
                  <p>
                    &bull; Older records to update:{" "}
                    {restorePreview.entriesToUpdate}
                  </p>
                  <p>
                    &bull; Skipped (newer local version preserved):{" "}
                    {restorePreview.entriesSkippedNewerLocal}
                  </p>
                  <p>
                    &bull; Vocabulary progress items:{" "}
                    {restorePreview.vocabProgressCount}
                  </p>
                  <div className="pt-2.5 flex items-center gap-2">
                    <button
                      onClick={handleConfirmRestore}
                      className="min-h-[36px] rounded-xl bg-[#2E7D5B] px-4 py-1.5 font-semibold text-white hover:opacity-90 active:scale-95 dark:bg-[#3E9C73] dark:text-[#111214]"
                    >
                      Confirm Safe Restore
                    </button>
                    <button
                      onClick={() => setRestorePreview(null)}
                      className="min-h-[36px] rounded-xl border border-[#E6E4DD] bg-white px-3.5 py-1.5 font-semibold text-[#1C1C1E] hover:bg-[#F2F0EA] dark:border-[#2A2B30] dark:bg-[#18191C] dark:text-[#F2F2F7]"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
