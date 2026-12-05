"use client";

import { useEffect, useState } from "react";
import { syncEngine } from "@/lib/db/sync-engine";
import { SyncState } from "@/types";
import { Check, Clock, RefreshCw, CloudOff, AlertCircle } from "lucide-react";
import { clsx } from "clsx";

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
    if (!isoStr) return "Local";
    const d = new Date(isoStr);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  return (
    <button
      onClick={handleSyncNow}
      disabled={state === "syncing"}
      className={clsx(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition-all active:scale-95 disabled:opacity-70",
        "border border-[#E6E4DD] bg-white/80 text-[#6E6D68] hover:text-[#1C1C1E] hover:border-[#D4D1C7]",
        "dark:border-[#2A2B30] dark:bg-[#18191C]/80 dark:text-[#98989F] dark:hover:text-[#F2F2F7]"
      )}
      title={
        state === "synced"
          ? `Synced (${formatLastSync(lastSyncedAt)}). Tap to sync now.`
          : state === "pending"
          ? `${pendingCount} pending change(s). Tap to sync.`
          : state === "syncing"
          ? "Syncing..."
          : state === "offline"
          ? "Offline mode — saved locally in IndexedDB."
          : `Sync failed: ${errorMsg || "Unknown error"}. Tap to retry.`
      }
    >
      {state === "synced" && (
        <>
          <span className="h-1.5 w-1.5 rounded-full bg-[#2E7D5B] dark:bg-[#3E9C73]" />
          <span className="hidden sm:inline">Synced</span>
        </>
      )}

      {state === "pending" && (
        <>
          <Clock className="h-3 w-3 text-[#B87324] dark:text-[#D9913B]" />
          <span>{pendingCount} pending</span>
        </>
      )}

      {state === "syncing" && (
        <>
          <RefreshCw className="h-3 w-3 text-[#3B6E8C] dark:text-[#5B93B5] animate-spin" />
          <span>Syncing</span>
        </>
      )}

      {state === "offline" && (
        <>
          <CloudOff className="h-3 w-3 text-[#6E6D68] dark:text-[#98989F]" />
          <span>Offline</span>
        </>
      )}

      {state === "error" && (
        <>
          <AlertCircle className="h-3 w-3 text-[#B84444] dark:text-[#D96666]" />
          <span className="text-[#B84444] dark:text-[#D96666]">Retry sync</span>
        </>
      )}
    </button>
  );
}
