import { db } from "./dexie";
import { syncEngine } from "./sync-engine";
import { DailyEntry, VocabularyProgress, Profile } from "@/types";
import { getDayNumber } from "@/lib/date-utils";
import { START_DATE } from "@/lib/constants";
import { calculateDailyCompletion } from "@/lib/completion";
import { calculateNextReview } from "@/lib/vocab";

function generateUUID(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export class Repository {
  /**
   * Retrieves a single daily entry by date string (YYYY-MM-DD).
   */
  async getEntryByDate(dateStr: string): Promise<DailyEntry | null> {
    const entry = await db.daily_entries.where("entry_date").equals(dateStr).first();
    return entry ?? null;
  }

  /**
   * Retrieves all daily entries stored locally.
   */
  async getAllEntries(): Promise<DailyEntry[]> {
    return db.daily_entries.toArray();
  }

  /**
   * Saves or updates a daily habit entry locally immediately and queues for sync.
   */
  async saveEntry(data: Partial<DailyEntry> & { entry_date: string }): Promise<DailyEntry> {
    const nowIso = new Date().toISOString();
    const existing = await this.getEntryByDate(data.entry_date);

    const dayNumber = data.day_number ?? (existing ? existing.day_number : getDayNumber(data.entry_date));
    const scoring = calculateDailyCompletion({
      ...existing,
      ...data,
    });

    const entry: DailyEntry = {
      id: existing?.id ?? data.id ?? generateUUID(),
      user_id: existing?.user_id ?? data.user_id ?? "local-user",
      entry_date: data.entry_date,
      day_number: dayNumber,
      workout_status: data.workout_status ?? existing?.workout_status ?? "not_done",
      workout_notes: data.workout_notes !== undefined ? data.workout_notes : existing?.workout_notes ?? null,
      diet_status: data.diet_status ?? existing?.diet_status ?? "not_followed",
      diet_notes: data.diet_notes !== undefined ? data.diet_notes : existing?.diet_notes ?? null,
      cat_study_status: data.cat_study_status ?? existing?.cat_study_status ?? "not_done",
      cat_study_minutes: data.cat_study_minutes ?? existing?.cat_study_minutes ?? 0,
      cat_study_section: data.cat_study_section ?? existing?.cat_study_section ?? "None",
      cat_study_notes: data.cat_study_notes !== undefined ? data.cat_study_notes : existing?.cat_study_notes ?? null,
      work_status: data.work_status ?? existing?.work_status ?? "completed",
      work_notes: data.work_notes !== undefined ? data.work_notes : existing?.work_notes ?? null,
      reading_status: data.reading_status ?? existing?.reading_status ?? "not_done",
      reading_minutes: data.reading_minutes ?? existing?.reading_minutes ?? 0,
      reading_pages: data.reading_pages ?? existing?.reading_pages ?? 0,
      reading_notes: data.reading_notes !== undefined ? data.reading_notes : existing?.reading_notes ?? null,
      nofap_status: data.nofap_status ?? existing?.nofap_status ?? "prefer_not_to_record",
      notes: data.notes !== undefined ? data.notes : existing?.notes ?? null,
      completion_percentage: scoring.completionPercentage,
      client_updated_at: nowIso,
      is_synced: false,
    };

    // 1. Save immediately to IndexedDB
    await db.daily_entries.put(entry);

    // 2. Queue into durable outbox with stable mutation ID
    await syncEngine.enqueueMutation({
      id: `entry_${entry.id}`,
      table: "daily_entries",
      action: existing ? "update" : "insert",
      record_id: entry.id,
      payload: entry,
      client_timestamp: nowIso,
    });

    return entry;
  }

  /**
   * Retrieves user progress for a specific vocabulary word.
   */
  async getVocabularyProgress(wordId: string): Promise<VocabularyProgress | null> {
    const prog = await db.vocabulary_progress.where("word_id").equals(wordId).first();
    return prog ?? null;
  }

  /**
   * Retrieves all vocabulary progress records.
   */
  async getAllVocabularyProgress(): Promise<VocabularyProgress[]> {
    return db.vocabulary_progress.toArray();
  }

  /**
   * Updates vocabulary learning status and spaced repetition.
   */
  async recordVocabularyReview(
    wordId: string,
    remembered: boolean
  ): Promise<VocabularyProgress> {
    const nowIso = new Date().toISOString();
    const existing = await this.getVocabularyProgress(wordId);
    const currentStage = existing?.review_stage ?? 0;

    const { nextStage, nextReviewAt } = calculateNextReview(currentStage, remembered);

    const updatedHistory = existing?.review_history ? [...existing.review_history] : [];
    updatedHistory.push({
      reviewed_at: nowIso,
      result: remembered ? "remembered" : "forgotten",
    });

    const progress: VocabularyProgress = {
      id: existing?.id ?? generateUUID(),
      user_id: existing?.user_id ?? "local-user",
      word_id: wordId,
      is_learned: true,
      learned_at: existing?.learned_at ?? nowIso,
      next_review_at: nextReviewAt,
      review_stage: nextStage,
      review_history: updatedHistory,
      client_updated_at: nowIso,
    };

    // 1. Save to IndexedDB
    await db.vocabulary_progress.put(progress);

    // 2. Queue mutation
    await syncEngine.enqueueMutation({
      id: `vocab_${progress.id}`,
      table: "vocabulary_progress",
      action: existing ? "update" : "insert",
      record_id: progress.id,
      payload: progress,
      client_timestamp: nowIso,
    });

    return progress;
  }

  /**
   * Toggles vocabulary marked as learned or unlearned.
   */
  async toggleVocabularyLearned(wordId: string, isLearned: boolean): Promise<VocabularyProgress> {
    const nowIso = new Date().toISOString();
    const existing = await this.getVocabularyProgress(wordId);

    const { nextStage, nextReviewAt } = isLearned
      ? calculateNextReview(0, true)
      : { nextStage: 0, nextReviewAt: null };

    const progress: VocabularyProgress = {
      id: existing?.id ?? generateUUID(),
      user_id: existing?.user_id ?? "local-user",
      word_id: wordId,
      is_learned: isLearned,
      learned_at: isLearned ? existing?.learned_at ?? nowIso : null,
      next_review_at: nextReviewAt,
      review_stage: nextStage,
      review_history: existing?.review_history ?? [],
      client_updated_at: nowIso,
    };

    await db.vocabulary_progress.put(progress);

    await syncEngine.enqueueMutation({
      id: `vocab_${progress.id}`,
      table: "vocabulary_progress",
      action: existing ? "update" : "insert",
      record_id: progress.id,
      payload: progress,
      client_timestamp: nowIso,
    });

    return progress;
  }

  /**
   * Retrieves profile.
   */
  async getProfile(): Promise<Profile | null> {
    const profile = await db.profiles.toCollection().first();
    return profile ?? null;
  }

  /**
   * Updates profile settings.
   */
  async saveProfile(data: Partial<Profile>): Promise<Profile> {
    const nowIso = new Date().toISOString();
    const existing = await this.getProfile();

    const profile: Profile = {
      id: existing?.id ?? data.id ?? "local-user",
      email: data.email !== undefined ? data.email : existing?.email ?? null,
      timezone: data.timezone ?? existing?.timezone ?? "Asia/Kolkata",
      start_date: data.start_date ?? existing?.start_date ?? START_DATE,
      theme: data.theme ?? existing?.theme ?? "light",
      reminder_enabled: data.reminder_enabled ?? existing?.reminder_enabled ?? false,
      reminder_time: data.reminder_time ?? existing?.reminder_time ?? "21:00",
      last_backup_at: data.last_backup_at !== undefined ? data.last_backup_at : existing?.last_backup_at ?? null,
      created_at: existing?.created_at ?? nowIso,
      updated_at: nowIso,
    };

    await db.profiles.put(profile);

    await syncEngine.enqueueMutation({
      id: `profile_${profile.id}`,
      table: "profiles",
      action: existing ? "update" : "insert",
      record_id: profile.id,
      payload: profile,
      client_timestamp: nowIso,
    });

    return profile;
  }
}

export const repository = new Repository();
