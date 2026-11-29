import { describe, it, expect, beforeEach } from "vitest";
import { db } from "@/lib/db/dexie";
import { repository } from "@/lib/db/repository";

describe("IndexedDB & Offline Persistence", () => {
  beforeEach(async () => {
    await db.daily_entries.clear();
    await db.vocabulary_progress.clear();
    await db.outbox.clear();
    await db.profiles.clear();
  });

  it("should immediately save habit entry locally in Dexie IndexedDB", async () => {
    const entry = await repository.saveEntry({
      entry_date: "2026-11-28",
      workout_status: "done",
      diet_status: "followed",
      cat_study_status: "done",
      cat_study_minutes: 45,
    });

    expect(entry.id).toBeTruthy();
    expect(entry.entry_date).toBe("2026-11-28");
    expect(entry.workout_status).toBe("done");

    // Verify stored in IndexedDB
    const stored = await db.daily_entries.get(entry.id);
    expect(stored).toBeDefined();
    expect(stored?.cat_study_minutes).toBe(45);
  });

  it("should queue mutation in outbox immediately with stable mutation id", async () => {
    const entry = await repository.saveEntry({
      entry_date: "2026-11-28",
      workout_status: "done",
    });

    const outboxItems = await db.outbox.toArray();
    expect(outboxItems.length).toBeGreaterThanOrEqual(1);

    const mutation = outboxItems.find((m) => m.record_id === entry.id);
    expect(mutation).toBeDefined();
    expect(mutation?.table).toBe("daily_entries");
    expect(mutation?.payload.entry_date).toBe("2026-11-28");
  });

  it("should update existing local record on subsequent edit without creating duplicates", async () => {
    // First edit
    const entry1 = await repository.saveEntry({
      entry_date: "2026-11-28",
      workout_status: "done",
    });

    // Second edit on same date
    const entry2 = await repository.saveEntry({
      entry_date: "2026-11-28",
      workout_status: "rest_day",
      workout_notes: "Scheduled active recovery",
    });

    expect(entry2.id).toBe(entry1.id);

    const allEntries = await db.daily_entries.toArray();
    expect(allEntries).toHaveLength(1);
    expect(allEntries[0].workout_status).toBe("rest_day");
    expect(allEntries[0].workout_notes).toBe("Scheduled active recovery");
  });

  it("should record vocabulary review in IndexedDB and queue outbox item", async () => {
    const progress = await repository.recordVocabularyReview("test-word-uuid-1", true);

    expect(progress.word_id).toBe("test-word-uuid-1");
    expect(progress.is_learned).toBe(true);
    expect(progress.review_stage).toBe(1);

    const storedVocab = await db.vocabulary_progress.get(progress.id);
    expect(storedVocab).toBeDefined();
    expect(storedVocab?.review_history).toHaveLength(1);

    const outboxItems = await db.outbox.where("table").equals("vocabulary_progress").toArray();
    expect(outboxItems.length).toBeGreaterThanOrEqual(1);
  });
});
