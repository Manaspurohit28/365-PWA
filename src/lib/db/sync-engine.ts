import { db } from "./dexie";
import { supabase, isSupabaseConfigured } from "@/lib/supabase/client";
import { SyncState, OutboxMutation, DailyEntry, VocabularyProgress } from "@/types";

export type SyncStateListener = (state: SyncState, details?: { pendingCount: number; lastSyncedAt?: string; error?: string }) => void;

class SyncEngine {
  private currentState: SyncState = "synced";
  private isRunning: boolean = false;
  private listeners: Set<SyncStateListener> = new Set();
  private retryTimeout: any = null;
  private retryAttempt: number = 0;
  private lastSyncedAt: string | null = null;
  private lastError: string | null = null;

  constructor() {
    if (typeof window !== "undefined") {
      window.addEventListener("online", () => this.handleNetworkChange(true));
      window.addEventListener("offline", () => this.handleNetworkChange(false));
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") {
          this.triggerSync();
        }
      });
    }
  }

  public subscribe(listener: SyncStateListener): () => void {
    this.listeners.add(listener);
    listener(this.currentState, {
      pendingCount: 0,
      lastSyncedAt: this.lastSyncedAt ?? undefined,
      error: this.lastError ?? undefined,
    });
    this.updatePendingCount();
    return () => this.listeners.delete(listener);
  }

  private notify() {
    db.outbox.count().then((count) => {
      this.listeners.forEach((listener) =>
        listener(this.currentState, {
          pendingCount: count,
          lastSyncedAt: this.lastSyncedAt ?? undefined,
          error: this.lastError ?? undefined,
        })
      );
    }).catch(() => {
      this.listeners.forEach((listener) =>
        listener(this.currentState, {
          pendingCount: 0,
          lastSyncedAt: this.lastSyncedAt ?? undefined,
          error: this.lastError ?? undefined,
        })
      );
    });
  }

  private setState(state: SyncState, error?: string) {
    this.currentState = state;
    if (error !== undefined) {
      this.lastError = error;
    }
    this.notify();
  }

  public async updatePendingCount() {
    const count = await db.outbox.count();
    if (count > 0 && this.currentState === "synced") {
      this.setState("pending");
    } else {
      this.notify();
    }
  }

  private handleNetworkChange(isOnline: boolean) {
    if (!isOnline) {
      this.setState("offline");
      if (this.retryTimeout) clearTimeout(this.retryTimeout);
    } else {
      this.setState("pending");
      this.retryAttempt = 0;
      this.triggerSync();
    }
  }

  public async enqueueMutation(mutation: Omit<OutboxMutation, "retry_count">): Promise<void> {
    const fullMutation: OutboxMutation = {
      ...mutation,
      retry_count: 0,
      last_error: null,
    };

    // Put into outbox (idempotent upsert by mutation id)
    await db.outbox.put(fullMutation);
    this.setState("pending");

    // Attempt immediate sync if online
    if (typeof navigator !== "undefined" && navigator.onLine) {
      this.triggerSync();
    }
  }

  public async triggerSync(): Promise<boolean> {
    if (this.isRunning) return false;
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      this.setState("offline");
      return false;
    }

    if (!isSupabaseConfigured()) {
      // Graceful local mode when Supabase credentials are placeholders
      this.setState("synced");
      return true;
    }

    this.isRunning = true;
    this.setState("syncing");

    try {
      const { data: sessionData, error: authError } = await supabase.auth.getSession();
      if (authError || !sessionData?.session?.user) {
        // User is not logged in; local outbox stays safely queued in IndexedDB
        this.isRunning = false;
        const count = await db.outbox.count();
        this.setState(count > 0 ? "pending" : "synced");
        return true;
      }

      const user = sessionData.session.user;

      // 1. Process Outbox Mutations (Push to remote)
      const pendingMutations = await db.outbox.toArray();
      for (const mut of pendingMutations) {
        try {
          if (mut.table === "daily_entries") {
            const entryData: any = { ...mut.payload, user_id: user.id };
            delete entryData.is_synced;

            const { error } = await supabase
              .from("daily_entries")
              .upsert(entryData, { onConflict: "user_id,entry_date" });

            if (error) throw error;

            // Mark local record as synced and delete from outbox
            await db.daily_entries.update(mut.record_id, { is_synced: true });
            await db.outbox.delete(mut.id);
          } else if (mut.table === "vocabulary_progress") {
            const progData = { ...mut.payload, user_id: user.id };

            const { error } = await supabase
              .from("vocabulary_progress")
              .upsert(progData, { onConflict: "user_id,word_id" });

            if (error) throw error;

            await db.outbox.delete(mut.id);
          } else if (mut.table === "profiles") {
            const profileData = { ...mut.payload, id: user.id };

            const { error } = await supabase
              .from("profiles")
              .upsert(profileData, { onConflict: "id" });

            if (error) throw error;

            await db.outbox.delete(mut.id);
          }
        } catch (err: any) {
          console.warn(`Outbox mutation ${mut.id} failed:`, err.message);
          await db.outbox.update(mut.id, {
            retry_count: (mut.retry_count || 0) + 1,
            last_error: err.message || "Sync failure",
          });
          throw err;
        }
      }

      // 2. Pull Remote Changes (Pull to local IndexedDB)
      await this.pullRemoteChanges(user.id);

      // Successfully synced
      this.lastSyncedAt = new Date().toISOString();
      await db.sync_state.put({
        key: "last_synced_at",
        value: this.lastSyncedAt,
        updated_at: this.lastSyncedAt,
      });

      this.retryAttempt = 0;
      this.isRunning = false;
      this.setState("synced");
      return true;
    } catch (err: any) {
      console.error("Sync error:", err);
      this.isRunning = false;
      this.setState("error", err.message || "Failed to sync");

      // Bounded exponential backoff retry: 2s, 4s, 8s, up to 60s
      this.retryAttempt++;
      const delayMs = Math.min(60000, Math.pow(2, this.retryAttempt) * 1000);
      if (this.retryTimeout) clearTimeout(this.retryTimeout);
      this.retryTimeout = setTimeout(() => {
        this.triggerSync();
      }, delayMs);

      return false;
    }
  }

  private async pullRemoteChanges(userId: string) {
    // Pull daily entries
    const { data: remoteEntries, error: entriesError } = await supabase
      .from("daily_entries")
      .select("*")
      .eq("user_id", userId);

    if (entriesError) throw entriesError;

    if (remoteEntries && remoteEntries.length > 0) {
      // Check which ones have pending outbox mutations so we don't overwrite local edits
      const pendingKeys = new Set(
        (await db.outbox.where("table").equals("daily_entries").toArray()).map(
          (m) => m.record_id
        )
      );

      for (const remote of remoteEntries) {
        if (!pendingKeys.has(remote.id)) {
          const local = await db.daily_entries.get(remote.id);
          // Conflict resolution: updated_at check
          if (!local || new Date(remote.updated_at) >= new Date(local.client_updated_at)) {
            await db.daily_entries.put({
              ...remote,
              is_synced: true,
            });
          }
        }
      }
    }

    // Pull vocabulary progress
    const { data: remoteVocab, error: vocabError } = await supabase
      .from("vocabulary_progress")
      .select("*")
      .eq("user_id", userId);

    if (vocabError) throw vocabError;

    if (remoteVocab && remoteVocab.length > 0) {
      const pendingVocabKeys = new Set(
        (await db.outbox.where("table").equals("vocabulary_progress").toArray()).map(
          (m) => m.record_id
        )
      );

      for (const remote of remoteVocab) {
        if (!pendingVocabKeys.has(remote.id)) {
          const local = await db.vocabulary_progress.get(remote.id);
          if (!local || new Date(remote.updated_at) >= new Date(local.client_updated_at)) {
            await db.vocabulary_progress.put(remote);
          }
        }
      }
    }

    // Pull profile
    const { data: remoteProfile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .maybeSingle();

    if (remoteProfile) {
      await db.profiles.put(remoteProfile);
    }
  }
}

export const syncEngine = new SyncEngine();
