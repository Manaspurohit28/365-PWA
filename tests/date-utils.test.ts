import { describe, it, expect } from "vitest";
import { 
  getDayNumber, 
  getDateForDayNumber, 
  getAllTrackingDates, 
  getTodayDateString, 
  formatDateDisplay,
  getEndDate,
  isFutureDate,
  isDateEnded 
} from "@/lib/date-utils";
import { START_DATE, END_DATE, TOTAL_DAYS } from "@/lib/constants";

describe("Date Utilities and 365 Days Range", () => {
  it("should have correct constants", () => {
    expect(START_DATE).toBe("2026-11-28");
    expect(END_DATE).toBe("2027-11-27");
    expect(TOTAL_DAYS).toBe(365);
  });

  it("should correctly number Day 1 as 2026-11-28 and Day 365 as 2027-11-27", () => {
    expect(getDayNumber("2026-11-28")).toBe(1);
    expect(getDateForDayNumber(1)).toBe("2026-11-28");

    expect(getDayNumber("2027-11-27")).toBe(365);
    expect(getDateForDayNumber(365)).toBe("2027-11-27");
  });

  it("should reject dates outside the 365 range with -1", () => {
    expect(getDayNumber("2026-11-27")).toBe(-1); // Day before start
    expect(getDayNumber("2027-11-28")).toBe(-1); // Day after end
    expect(getDayNumber("2025-01-01")).toBe(-1);
    expect(() => getDateForDayNumber(0)).toThrow();
    expect(() => getDateForDayNumber(366)).toThrow();
  });

  it("should handle February 2027 correctly (non-leap year, 28 days)", () => {
    // 2026-11-28 (Day 1), 2026-11-30 is Day 3.
    // Dec 31: 3 + 31 = 34 (Day 34 is 2026-12-31)
    // Jan 31: 34 + 31 = 65 (Day 65 is 2027-01-31)
    // Feb 28: 65 + 28 = 93 (Day 93 is 2027-02-28)
    // Mar 1: Day 94 is 2027-03-01
    expect(getDateForDayNumber(93)).toBe("2027-02-28");
    expect(getDayNumber("2027-02-28")).toBe(93);
    expect(getDateForDayNumber(94)).toBe("2027-03-01");
    expect(getDayNumber("2027-03-01")).toBe(94);
  });

  it("should generate exactly 365 distinct sequential date strings", () => {
    const dates = getAllTrackingDates();
    expect(dates).toHaveLength(365);
    expect(dates[0]).toBe("2026-11-28");
    expect(dates[364]).toBe("2027-11-27");

    const uniqueSet = new Set(dates);
    expect(uniqueSet.size).toBe(365);
  });

  it("should format dates cleanly without timezone drift", () => {
    const formatted = formatDateDisplay("2026-11-28", { weekday: "short" });
    expect(formatted).toContain("Nov 28, 2026");
    expect(formatted).toContain("Sat");
  });

  it("should compute today's date in Asia/Kolkata timezone", () => {
    const todayKolkata = getTodayDateString("Asia/Kolkata");
    expect(todayKolkata).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("should support custom start dates for 365-day window", () => {
    const customStart = "2026-12-06";
    expect(getDayNumber("2026-12-06", customStart)).toBe(1);
    expect(getEndDate(customStart)).toBe("2027-12-05");
    expect(getDayNumber("2027-12-05", customStart)).toBe(365);
    expect(getDayNumber("2026-12-05", customStart)).toBe(-1);
    expect(getAllTrackingDates(customStart)).toHaveLength(365);
  });
});
