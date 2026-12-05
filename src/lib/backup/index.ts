import { db } from "@/lib/db/dexie";
import { repository } from "@/lib/db/repository";
import { BackupData, BackupSchema, DailyEntry } from "@/types";
import { START_DATE, END_DATE, TOTAL_DAYS, DEFAULT_TIMEZONE } from "@/lib/constants";
import { getEndDate } from "@/lib/date-utils";

export interface RestorePreview {
  valid: boolean;
  version: number;
  exportedAt: string;
  totalEntriesInBackup: number;
  entriesToInsert: number;
  entriesToUpdate: number;
  entriesSkippedNewerLocal: number;
  vocabProgressCount: number;
  hasProfile: boolean;
  errors: string[];
}

export class BackupService {
  /**
   * Generates a complete, versioned JSON backup of all user data.
   */
  async exportJSON(): Promise<string> {
    const dailyEntries = await db.daily_entries.toArray();
    const vocabProgress = await db.vocabulary_progress.toArray();
    const profile = await repository.getProfile();

    const activeStartDate = profile?.start_date ?? START_DATE;
    const backupData: BackupData = {
      version: 1,
      exported_at: new Date().toISOString(),
      app: "365 — One Day at a Time",
      profile: profile ?? undefined,
      daily_entries: dailyEntries,
      vocabulary_progress: vocabProgress,
      date_metadata: {
        start_date: activeStartDate,
        end_date: getEndDate(activeStartDate),
        total_days: TOTAL_DAYS,
        timezone: profile?.timezone ?? DEFAULT_TIMEZONE,
      },
    };

    // Update last_backup_at on profile
    await repository.saveProfile({ last_backup_at: backupData.exported_at });

    return JSON.stringify(backupData, null, 2);
  }

  /**
   * Generates CSV string of daily tracking records.
   */
  async exportCSV(): Promise<string> {
    const entries = await db.daily_entries.orderBy("day_number").toArray();
    const headers = [
      "Day Number",
      "Date",
      "Completion %",
      "Workout Status",
      "Workout Notes",
      "Diet Status",
      "Diet Notes",
      "CAT Study Status",
      "CAT Minutes",
      "CAT Section",
      "CAT Notes",
      "Work Status",
      "Work Notes",
      "Reading Status",
      "Reading Minutes",
      "Reading Pages",
      "Reading Notes",
      "NoFap Status",
      "General Notes",
    ];

    const escapeCsv = (val: any) => {
      if (val === null || val === undefined) return '""';
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const rows = entries.map((e) => [
      e.day_number,
      e.entry_date,
      e.completion_percentage,
      e.workout_status,
      escapeCsv(e.workout_notes),
      e.diet_status,
      escapeCsv(e.diet_notes),
      e.cat_study_status,
      e.cat_study_minutes,
      e.cat_study_section,
      escapeCsv(e.cat_study_notes),
      e.work_status,
      escapeCsv(e.work_notes),
      e.reading_status,
      e.reading_minutes,
      e.reading_pages,
      escapeCsv(e.reading_notes),
      e.nofap_status,
      escapeCsv(e.notes),
    ]);

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    return csvContent;
  }

  /**
   * Validates and inspects backup JSON string, returning a safe preview before restoring.
   */
  async previewRestore(jsonString: string): Promise<RestorePreview> {
    const errors: string[] = [];
    let parsed: any;

    try {
      parsed = JSON.parse(jsonString);
    } catch {
      return {
        valid: false,
        version: 0,
        exportedAt: "",
        totalEntriesInBackup: 0,
        entriesToInsert: 0,
        entriesToUpdate: 0,
        entriesSkippedNewerLocal: 0,
        vocabProgressCount: 0,
        hasProfile: false,
        errors: ["Invalid JSON format."],
      };
    }

    const validation = BackupSchema.safeParse(parsed);
    if (!validation.success) {
      validation.error.issues.forEach((issue) => {
        errors.push(`${issue.path.join(".")}: ${issue.message}`);
      });
      return {
        valid: false,
        version: parsed.version ?? 0,
        exportedAt: parsed.exported_at ?? "",
        totalEntriesInBackup: Array.isArray(parsed.daily_entries) ? parsed.daily_entries.length : 0,
        entriesToInsert: 0,
        entriesToUpdate: 0,
        entriesSkippedNewerLocal: 0,
        vocabProgressCount: Array.isArray(parsed.vocabulary_progress) ? parsed.vocabulary_progress.length : 0,
        hasProfile: Boolean(parsed.profile),
        errors,
      };
    }

    const backup = validation.data;
    const existingEntries = await db.daily_entries.toArray();
    const existingByDate = new Map(existingEntries.map((e) => [e.entry_date, e]));

    let entriesToInsert = 0;
    let entriesToUpdate = 0;
    let entriesSkippedNewerLocal = 0;

    for (const bEntry of backup.daily_entries) {
      const existing = existingByDate.get(bEntry.entry_date);
      if (!existing) {
        entriesToInsert++;
      } else {
        const backupTime = new Date(bEntry.client_updated_at || bEntry.updated_at || 0).getTime();
        const localTime = new Date(existing.client_updated_at || existing.updated_at || 0).getTime();

        if (backupTime >= localTime) {
          entriesToUpdate++;
        } else {
          entriesSkippedNewerLocal++;
        }
      }
    }

    return {
      valid: true,
      version: backup.version,
      exportedAt: backup.exported_at,
      totalEntriesInBackup: backup.daily_entries.length,
      entriesToInsert,
      entriesToUpdate,
      entriesSkippedNewerLocal,
      vocabProgressCount: backup.vocabulary_progress.length,
      hasProfile: Boolean(backup.profile),
      errors: [],
    };
  }

  /**
   * Restores verified backup into local database without overwriting newer records.
   */
  async executeRestore(jsonString: string): Promise<{ restoredEntries: number; skippedEntries: number }> {
    const preview = await this.previewRestore(jsonString);
    if (!preview.valid) {
      throw new Error(`Cannot restore invalid backup: ${preview.errors.join(", ")}`);
    }

    const backup: BackupData = JSON.parse(jsonString);
    const existingEntries = await db.daily_entries.toArray();
    const existingByDate = new Map(existingEntries.map((e) => [e.entry_date, e]));

    let restored = 0;
    let skipped = 0;

    // Restore daily entries
    for (const bEntry of backup.daily_entries) {
      const existing = existingByDate.get(bEntry.entry_date);
      if (!existing) {
        await repository.saveEntry(bEntry);
        restored++;
      } else {
        const backupTime = new Date(bEntry.client_updated_at || bEntry.updated_at || 0).getTime();
        const localTime = new Date(existing.client_updated_at || existing.updated_at || 0).getTime();

        if (backupTime >= localTime) {
          await repository.saveEntry({ ...bEntry, id: existing.id });
          restored++;
        } else {
          skipped++;
        }
      }
    }

    // Restore vocabulary progress
    for (const bVocab of backup.vocabulary_progress) {
      const existingVocab = await repository.getVocabularyProgress(bVocab.word_id);
      if (!existingVocab) {
        await db.vocabulary_progress.put(bVocab);
      } else {
        const backupTime = new Date(bVocab.client_updated_at || bVocab.updated_at || 0).getTime();
        const localTime = new Date(existingVocab.client_updated_at || existingVocab.updated_at || 0).getTime();
        if (backupTime >= localTime) {
          await db.vocabulary_progress.put({ ...bVocab, id: existingVocab.id });
        }
      }
    }

    // Restore profile if present
    if (backup.profile) {
      await repository.saveProfile(backup.profile);
    }

    return { restoredEntries: restored, skippedEntries: skipped };
  }

  /**
   * Checks whether a weekly backup reminder should be shown.
   */
  isBackupReminderDue(lastBackupAt: string | null | undefined): boolean {
    if (!lastBackupAt) return true;
    const lastTime = new Date(lastBackupAt).getTime();
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    return Date.now() - lastTime > sevenDaysMs;
  }
}

export const backupService = new BackupService();
