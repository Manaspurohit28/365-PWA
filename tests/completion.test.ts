import { describe, it, expect } from "vitest";
import { calculateDailyCompletion, calculateStreaks } from "@/lib/completion";
import { DailyEntry } from "@/types";

describe("Daily Completion & Fair Scoring", () => {
  it("should return 100% when all habits are done", () => {
    const entry: Partial<DailyEntry> = {
      workout_status: "done",
      diet_status: "followed",
      cat_study_status: "done",
      cat_study_minutes: 60,
      work_status: "completed",
      reading_status: "done",
      reading_pages: 15,
      nofap_status: "maintained",
    };

    const res = calculateDailyCompletion(entry);
    expect(res.completionPercentage).toBe(100);
    expect(res.completedCount).toBe(6);
    expect(res.totalApplicableHabits).toBe(6);
  });

  it("should NOT penalize rest days or weekends (fair N/A handling)", () => {
    // Workout is rest day (N/A)
    // Work is weekend (N/A)
    // NoFap is prefer not to record (N/A)
    // Active habits: Diet (followed = 1.0), CAT study (done = 1.0), Reading (done = 1.0)
    // 3 out of 3 applicable habits completed = 100%
    const entry: Partial<DailyEntry> = {
      workout_status: "rest_day",
      diet_status: "followed",
      cat_study_status: "done",
      work_status: "weekend",
      reading_status: "done",
      nofap_status: "prefer_not_to_record",
    };

    const res = calculateDailyCompletion(entry);
    expect(res.completionPercentage).toBe(100);
    expect(res.totalApplicableHabits).toBe(3);
    expect(res.completedCount).toBe(3);
    expect(res.explanation).toContain("3 scheduled rest / N/A excluded");
  });

  it("should compute partial credit correctly for diet (50%)", () => {
    const entry: Partial<DailyEntry> = {
      workout_status: "done", // 1.0
      diet_status: "partially_followed", // 0.5
      cat_study_status: "not_done", // 0.0
      work_status: "leave", // N/A
      reading_status: "not_done", // 0.0
      nofap_status: "prefer_not_to_record", // N/A
    };

    // Applicable: Workout (1.0), Diet (0.5), CAT (0), Reading (0) = 4 applicable, total score = 1.5
    // 1.5 / 4 = 37.5%
    const res = calculateDailyCompletion(entry);
    expect(res.completionPercentage).toBe(37.5);
  });

  it("should never produce NaN if all habits are scheduled rest/N/A", () => {
    const entry: Partial<DailyEntry> = {
      workout_status: "rest_day",
      work_status: "weekend",
      nofap_status: "prefer_not_to_record",
    };
    const res = calculateDailyCompletion(entry);
    expect(res.completionPercentage).toBeGreaterThanOrEqual(0);
    expect(res.completionPercentage).toBeLessThanOrEqual(100);
    expect(Number.isNaN(res.completionPercentage)).toBe(false);
  });
});

describe("Honest Streak Calculation", () => {
  it("should accurately track streaks with threshold ≥ 60%", () => {
    const allDates = ["2026-11-28", "2026-11-29", "2026-11-30", "2026-12-01"];
    const entriesMap: Record<string, DailyEntry> = {
      "2026-11-28": { completion_percentage: 80 } as any,
      "2026-11-29": { completion_percentage: 100 } as any,
      "2026-11-30": { completion_percentage: 75 } as any,
      "2026-12-01": { completion_percentage: 0 } as any, // Today not finished
    };

    const stats = calculateStreaks(entriesMap, allDates, "2026-12-01", 60);
    // Yesterday was Nov 30, streak unbroken from 28 to 30 = 3 days
    expect(stats.currentStreak).toBe(3);
    expect(stats.longestStreak).toBe(3);
  });
});
