"use client";

import { useEffect, useState, useRef } from "react";
import { repository } from "@/lib/db/repository";
import { backupService, RestorePreview } from "@/lib/backup";
import { syncEngine } from "@/lib/db/sync-engine";
import { useAuth } from "@/context/AuthContext";
import { Profile, SyncState } from "@/types";
import { DEFAULT_TIMEZONE } from "@/lib/constants";
import { 
  Settings, 
  Download, 
  Upload, 
  User, 
  Globe, 
  Moon, 
  Sun, 
  Bell, 
  RefreshCw, 
  AlertTriangle, 
  Check, 
  LogOut,
  ShieldAlert,
  FileText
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
  const { user, signIn, signUp, signOut, isConfigured } = useAuth();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [theme, setTheme] = useState<"light" | "dark" | "system">("light");
  const [timezone, setTimezone] = useState<string>(DEFAULT_TIMEZONE);
  const [reminderEnabled, setReminderEnabled] = useState<boolean>(false);
  const [reminderTime, setReminderTime] = useState<string>("21:00");

  // Auth form state
  const [authEmail, setAuthEmail] = useState<string>("");
  const [authPassword, setAuthPassword] = useState<string>("");
  const [isSignUpMode, setIsSignUpMode] = useState<boolean>(false);
  const [authLoading, setAuthLoading] = useState<boolean>(false);
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  // Backup & Restore
  const [restorePreview, setRestorePreview] = useState<RestorePreview | null>(null);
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
        setReminderEnabled(p.reminder_enabled || false);
        setReminderTime(p.reminder_time || "21:00");
      }
    });

    const unsub = syncEngine.subscribe((st, details) => {
      if (!mounted) return;
      setSyncState(st);
      if (details?.lastSyncedAt) {
        const d = new Date(details.lastSyncedAt);
        setLastSyncText(d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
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

    // Apply theme to document element
    if (updates.theme) {
      if (updates.theme === "dark") {
        document.documentElement.classList.add("dark");
      } else if (updates.theme === "light") {
        document.documentElement.classList.remove("dark");
      } else {
        // system
        const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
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
        const { error, requiresEmailConfirmation } = await signUp(authEmail, authPassword);
        if (error) throw error;
        if (requiresEmailConfirmation) {
          setAuthMessage("Account created! Please check your email to confirm registration.");
        } else {
          setAuthMessage("Account created and logged in!");
        }
      } else {
        const { error } = await signIn(authEmail, authPassword);
        if (error) throw error;
        setAuthMessage("Logged in successfully! Data will sync across devices.");
      }
      setAuthPassword("");
    } catch (err: any) {
      setAuthError(err.message || "Authentication failed");
    } finally {
      setAuthLoading(false);
    }
  };

  const isReminderDue = backupService.isBackupReminderDue(profile?.last_backup_at);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/90">
        <div className="flex items-center gap-2">
          <Settings className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Settings & Data Management
          </h2>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Device synchronization, reliable backups, timezone preferences, and appearance.
        </p>
      </div>

      {/* Weekly Backup Reminder Banner */}
      {isReminderDue && (
        <div className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs dark:border-amber-900/60 dark:bg-amber-950/30">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <div>
              <p className="font-semibold text-amber-900 dark:text-amber-200">
                Weekly Backup Recommended
              </p>
              <p className="text-amber-700 dark:text-amber-400">
                You have not exported a backup in the last 7 days. Always keep an independent copy.
              </p>
            </div>
          </div>
          <button
            onClick={handleExportJSON}
            className="rounded-lg bg-amber-600 px-3 py-1.5 font-semibold text-white hover:bg-amber-500 shrink-0"
          >
            Export Now
          </button>
        </div>
      )}

      {/* Cloud Account & Cross-Device Sync */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/90">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <User className="h-5 w-5 text-slate-700 dark:text-slate-300" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Account & Synchronization
            </h3>
          </div>
          <button
            onClick={() => syncEngine.triggerSync()}
            disabled={syncState === "syncing"}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          >
            <RefreshCw className={clsx("h-3 w-3", syncState === "syncing" && "animate-spin")} />
            Sync Now
          </button>
        </div>

        {user ? (
          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
              <div>
                <p className="font-semibold text-slate-900 dark:text-slate-100">{user.email}</p>
                <p className="text-slate-500 dark:text-slate-400">
                  Last synced: {lastSyncText} • Status: {syncState}
                </p>
              </div>
              <button
                onClick={signOut}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-slate-700 dark:bg-slate-800 dark:text-rose-400"
              >
                <LogOut className="h-3.5 w-3.5" /> Sign Out
              </button>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Your entries are protected by Row Level Security and automatically synced across phone, tablet, and laptop.
            </p>
          </div>
        ) : (
          <div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mb-4">
              Sign in to keep your daily records synchronized across your Android phone, iPhone, and computer.
            </p>

            <form onSubmit={handleAuthSubmit} className="space-y-3 max-w-sm text-xs">
              <div>
                <label className="font-medium text-slate-700 dark:text-slate-300 block mb-1">
                  Email
                </label>
                <input
                  type="email"
                  required
                  placeholder="your.email@example.com"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="font-medium text-slate-700 dark:text-slate-300 block mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="••••••••"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              {authError && (
                <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">{authError}</p>
              )}
              {authMessage && (
                <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                  {authMessage}
                </p>
              )}

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="submit"
                  disabled={authLoading}
                  className="rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900"
                >
                  {authLoading ? "Processing..." : isSignUpMode ? "Create Account" : "Sign In"}
                </button>
                <button
                  type="button"
                  onClick={() => setIsSignUpMode(!isSignUpMode)}
                  className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 underline"
                >
                  {isSignUpMode ? "Already have an account? Sign in" : "Need an account? Sign up"}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* Preferences: Timezone & Theme */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/90 space-y-4">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Preferences & Timezone
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          {/* Timezone */}
          <div>
            <label className="font-medium text-slate-700 dark:text-slate-300 block mb-1">
              Tracking Timezone
            </label>
            <select
              value={timezone}
              onChange={(e) => {
                const tz = e.target.value;
                setTimezone(tz);
                handleSaveProfileSettings({ timezone: tz });
              }}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-100"
            >
              {COMMON_TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-slate-400 mt-1">
              Timezone changes do not alter historical entry dates.
            </p>
          </div>

          {/* Theme */}
          <div>
            <label className="font-medium text-slate-700 dark:text-slate-300 block mb-1">
              Theme Mode
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {(["light", "dark", "system"] as const).map((th) => (
                <button
                  key={th}
                  onClick={() => {
                    setTheme(th);
                    handleSaveProfileSettings({ theme: th });
                  }}
                  className={clsx(
                    "py-2 px-1 text-xs font-semibold rounded-lg border capitalize transition",
                    theme === th
                      ? "bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900"
                      : "border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-400"
                  )}
                >
                  {th}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Backup, Export & Restore */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/90 space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Backup & Data Portability
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Never lose your records. Export your entire habit history, vocabulary progress, and notes as JSON or CSV.
          </p>
        </div>

        {/* Export Buttons */}
        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={handleExportJSON}
            disabled={isExporting}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Download className="h-4 w-4" /> Export Complete Backup (JSON)
          </button>

          <button
            onClick={handleExportCSV}
            disabled={isExporting}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <FileText className="h-4 w-4" /> Export Records (CSV)
          </button>
        </div>

        {profile?.last_backup_at && (
          <p className="text-[11px] text-slate-400 font-mono">
            Last successful backup: {new Date(profile.last_backup_at).toLocaleString()}
          </p>
        )}

        {/* Restore Section */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
            Restore from JSON Backup
          </h4>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileSelect}
            className="text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-900 file:text-white dark:file:bg-slate-100 dark:file:text-slate-900 hover:file:opacity-90"
          />

          {restoreStatus && (
            <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              {restoreStatus}
            </p>
          )}

          {/* Restore Preview Card */}
          {restorePreview && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/60 text-xs space-y-2">
              <div className="flex items-center justify-between font-semibold">
                <span>Backup Preview (v{restorePreview.version})</span>
                <span className="text-slate-500">
                  Exported: {new Date(restorePreview.exportedAt).toLocaleDateString()}
                </span>
              </div>

              {!restorePreview.valid ? (
                <div className="text-rose-600 dark:text-rose-400 space-y-1">
                  <p className="font-semibold">Validation Errors:</p>
                  {restorePreview.errors.map((err, i) => (
                    <p key={i}>• {err}</p>
                  ))}
                </div>
              ) : (
                <div className="space-y-1 text-slate-700 dark:text-slate-300">
                  <p>• Total records in backup: {restorePreview.totalEntriesInBackup}</p>
                  <p>• New records to add: {restorePreview.entriesToInsert}</p>
                  <p>• Older records to update: {restorePreview.entriesToUpdate}</p>
                  <p>• Skipped (newer local version preserved): {restorePreview.entriesSkippedNewerLocal}</p>
                  <p>• Vocabulary progress items: {restorePreview.vocabProgressCount}</p>
                  <div className="pt-2 flex items-center gap-2">
                    <button
                      onClick={handleConfirmRestore}
                      className="rounded-lg bg-emerald-600 px-3.5 py-1.5 font-semibold text-white hover:bg-emerald-500 active:scale-95"
                    >
                      Confirm Safe Restore
                    </button>
                    <button
                      onClick={() => setRestorePreview(null)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
