"use client";

import { useEffect, useState } from "react";
import { syncEngine } from "@/lib/db/sync-engine";
import { SyncState } from "@/types";
import { CheckCircle2, Clock, RefreshCw, CloudOff, AlertCircle } from "lucide-react";

export function SyncIndicator() {
  const [state, setState] = useState<SyncState>("synced");
  const [pendingCount, setPendingCount] = useState<number>(0);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = syncEngine.subscribe((newState, details) => {
      setState(newState);
      if (details) {
        setPendingCount(details.pendingCount);
        if (details.lastSyncedAt) setLastSyncedAt(details.lastSyncedAt);
        if (details.error) setErrorMsg(details.error);
      }
    });

    return unsubscribe;
  }, []);

  const handleSyncNow = () => {
    syncEngine.triggerSync();
  };

  const formatLastSync = (isoStr: string | null) => {
    if (!isoStr) return "Not synced yet";
    const d = new Date(isoStr);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={handleSyncNow}
        disabled={state === "syncing"}
        className="group flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/80 px-2.5 py-1 text-xs font-medium text-slate-700 shadow-sm backdrop-blur transition hover:border-slate-300 hover:bg-white active:scale-95 disabled:opacity-75 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-300 dark:hover:border-slate-700"
        title={
          state === "synced"
            ? `Synced at ${formatLastSync(lastSyncedAt)}. Tap to sync now.`
            : state === "pending"
            ? `${pendingCount} changes waiting to sync. Tap to sync now.`
            : state === "syncing"
            ? "Syncing data across devices..."
            : state === "offline"
            ? "Offline. Changes are saved locally in IndexedDB."
            : `Sync failed: ${errorMsg || "Unknown error"}. Tap to retry.`
        }
      >
        {state === "synced" && (
          <>
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <span className="hidden sm:inline">Synced</span>
          </>
        )}

        {state === "pending" && (
          <>
            <Clock className="h-3.5 w-3.5 text-amber-500 animate-pulse" />
            <span>{pendingCount} Pending</span>
          </>
        )}

        {state === "syncing" && (
          <>
            <RefreshCw className="h-3.5 w-3.5 text-sky-500 animate-spin" />
            <span>Syncing...</span>
          </>
        )}

        {state === "offline" && (
          <>
            <CloudOff className="h-3.5 w-3.5 text-slate-400" />
            <span>Offline</span>
          </>
        )}

        {state === "error" && (
          <>
            <AlertCircle className="h-3.5 w-3.5 text-rose-500" />
            <span className="text-rose-600 dark:text-rose-400">Sync retry</span>
          </>
        )}
      </button>
    </div>
  );
}
