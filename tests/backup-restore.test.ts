import { describe, it, expect, beforeEach } from "vitest";
import { db } from "@/lib/db/dexie";
import { repository } from "@/lib/db/repository";
import { backupService } from "@/lib/backup";

describe("Backup, Export and Restore Service", () => {
  beforeEach(async () => {
    await db.daily_entries.clear();
    await db.vocabulary_progress.clear();
    await db.outbox.clear();
    await db.profiles.clear();
  });

  it("should export versioned JSON containing full user state and metadata", async () => {
    await repository.saveEntry({
      entry_date: "2026-11-28",
      workout_status: "done",
      diet_status: "followed",
      cat_study_status: "done",
      cat_study_minutes: 90,
      notes: "First day completed strong",
    });

    await repository.recordVocabularyReview("sample-word-id", true);

    const jsonStr = await backupService.exportJSON();
    const parsed = JSON.parse(jsonStr);

    expect(parsed.version).toBe(1);
    expect(parsed.app).toBe("365 — One Day at a Time");
    expect(parsed.date_metadata.start_date).toBe("2026-11-28");
    expect(parsed.date_metadata.end_date).toBe("2027-11-27");
    expect(parsed.date_metadata.total_days).toBe(365);
    expect(parsed.daily_entries).toHaveLength(1);
    expect(parsed.daily_entries[0].notes).toBe("First day completed strong");
    expect(parsed.vocabulary_progress).toHaveLength(1);
  });

  it("should export CSV formatted tracking records", async () => {
    await repository.saveEntry({
      entry_date: "2026-11-28",
      workout_status: "done",
      workout_notes: "5k run",
      cat_study_status: "done",
      cat_study_minutes: 60,
    });

    const csvStr = await backupService.exportCSV();
    expect(csvStr).toContain("Day Number,Date,Completion %");
    expect(csvStr).toContain("2026-11-28");
    expect(csvStr).toContain("5k run");
  });

  it("should reject corrupted or invalid backup files with detailed preview errors", async () => {
    const invalidJson = '{"version": 1, "app": "Wrong App", "daily_entries": "not-an-array"}';
    const preview = await backupService.previewRestore(invalidJson);

    expect(preview.valid).toBe(false);
    expect(preview.errors.length).toBeGreaterThan(0);
  });

  it("should perform safe restore without overwriting newer local edits", async () => {
    // 1. Existing local entry created later
    await repository.saveEntry({
      entry_date: "2026-11-28",
      workout_status: "done",
      workout_notes: "NEWER LOCAL NOTE",
      client_updated_at: "2026-12-01T12:00:00Z",
    });

    // 2. Old backup created earlier
    const oldBackup = {
      version: 1,
      exported_at: "2026-11-29T10:00:00Z",
      app: "365 — One Day at a Time",
      daily_entries: [
        {
          entry_date: "2026-11-28",
          day_number: 1,
          workout_status: "not_done",
          workout_notes: "OLD NOTE",
          diet_status: "not_followed",
          cat_study_status: "not_done",
          cat_study_minutes: 0,
          cat_study_section: "None",
          work_status: "completed",
          reading_status: "not_done",
          reading_minutes: 0,
          reading_pages: 0,
          nofap_status: "prefer_not_to_record",
          completion_percentage: 0,
          client_updated_at: "2026-11-28T10:00:00Z", // Older timestamp
        },
      ],
      vocabulary_progress: [],
      date_metadata: {
        start_date: "2026-11-28",
        end_date: "2027-11-27",
        total_days: 365,
        timezone: "Asia/Kolkata",
      },
    };

    const preview = await backupService.previewRestore(JSON.stringify(oldBackup));
    expect(preview.valid).toBe(true);
    expect(preview.entriesSkippedNewerLocal).toBe(1);

    const restoreResult = await backupService.executeRestore(JSON.stringify(oldBackup));
    expect(restoreResult.skippedEntries).toBe(1);

    // Verify local newer note was preserved
    const entryAfterRestore = await repository.getEntryByDate("2026-11-28");
    expect(entryAfterRestore?.workout_notes).toBe("NEWER LOCAL NOTE");
  });
});
