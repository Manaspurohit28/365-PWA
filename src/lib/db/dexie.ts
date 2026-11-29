import Dexie, { type Table } from "dexie";
import { DailyEntry, VocabularyProgress, Profile, OutboxMutation } from "@/types";

export interface SyncStatusRecord {
  key: string; // e.g. 'last_sync_timestamp', 'status'
  value: string;
  updated_at: string;
}

export class PHTDatabase extends Dexie {
  daily_entries!: Table<DailyEntry, string>;
  vocabulary_progress!: Table<VocabularyProgress, string>;
  profiles!: Table<Profile, string>;
  outbox!: Table<OutboxMutation, string>;
  sync_state!: Table<SyncStatusRecord, string>;

  constructor() {
    super("pht_365_db");

    this.version(1).stores({
      daily_entries: "id, user_id, entry_date, day_number, client_updated_at, is_synced",
      vocabulary_progress: "id, user_id, word_id, is_learned, next_review_at, client_updated_at",
      profiles: "id, client_updated_at",
      outbox: "id, table, record_id, client_timestamp, retry_count",
      sync_state: "key, updated_at",
    });
  }
}

export const db = new PHTDatabase();
