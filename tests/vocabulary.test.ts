import { describe, it, expect } from "vitest";
import { SEED_VOCABULARY_WORDS, getWordForDate, getWordForDayNumber, calculateNextReview } from "@/lib/vocab";

describe("Vocabulary Dataset & Deterministic Assignment", () => {
  it("should have exactly 365 curated vocabulary words", () => {
    expect(SEED_VOCABULARY_WORDS).toHaveLength(365);
  });

  it("should contain completely unique words with no duplicates", () => {
    const wordNames = SEED_VOCABULARY_WORDS.map((w) => w.word.toLowerCase());
    const uniqueSet = new Set(wordNames);
    expect(uniqueSet.size).toBe(365);
  });

  it("should have all required rich lexical fields populated for every single word", () => {
    SEED_VOCABULARY_WORDS.forEach((w) => {
      expect(w.id).toBeTruthy();
      expect(w.day_number).toBeGreaterThanOrEqual(1);
      expect(w.day_number).toBeLessThanOrEqual(365);
      expect(w.word.trim().length).toBeGreaterThan(0);
      expect(w.pronunciation.trim().length).toBeGreaterThan(0);
      expect(w.part_of_speech.trim().length).toBeGreaterThan(0);
      expect(w.simple_definition.trim().length).toBeGreaterThan(0);
      expect(w.hindi_meaning.trim().length).toBeGreaterThan(0);
      expect(w.example_sentence.trim().length).toBeGreaterThan(0);
      expect(w.synonyms.length).toBeGreaterThan(0);
      expect(w.antonyms.length).toBeGreaterThan(0);
      expect(["easy", "medium", "advanced"]).toContain(w.difficulty_level);
      expect(["CAT VARC", "Interviews", "Professional", "Academic"]).toContain(w.category);
    });
  });

  it("should return stable, deterministic word for a given date across reopens", () => {
    const wordDay1First = getWordForDate("2026-11-28");
    const wordDay1Second = getWordForDate("2026-11-28");
    expect(wordDay1First.word).toBe(wordDay1Second.word);
    expect(wordDay1First.day_number).toBe(1);

    const wordDay365 = getWordForDate("2027-11-27");
    expect(wordDay365.day_number).toBe(365);
  });

  it("should provide a deterministic fallback for dates outside 365 range", () => {
    const fallbackWord = getWordForDate("2028-05-15");
    expect(fallbackWord).toBeDefined();
    expect(fallbackWord.word).toBeTruthy();
  });
});

describe("Spaced Repetition Engine", () => {
  it("should advance stages at 1, 3, 7, 14, 30 days when remembered", () => {
    const baseDate = new Date("2026-11-28T10:00:00Z");

    // Stage 0 -> Stage 1 (interval 1 day)
    const review1 = calculateNextReview(0, true, baseDate);
    expect(review1.nextStage).toBe(1);
    const date1 = new Date(review1.nextReviewAt!);
    expect(date1.toISOString().slice(0, 10)).toBe("2026-11-29");

    // Stage 1 -> Stage 2 (interval 3 days)
    const review2 = calculateNextReview(1, true, baseDate);
    expect(review2.nextStage).toBe(2);
    const date2 = new Date(review2.nextReviewAt!);
    expect(date2.toISOString().slice(0, 10)).toBe("2026-12-01");

    // Stage 2 -> Stage 3 (interval 7 days)
    const review3 = calculateNextReview(2, true, baseDate);
    expect(review3.nextStage).toBe(3);
    const date3 = new Date(review3.nextReviewAt!);
    expect(date3.toISOString().slice(0, 10)).toBe("2026-12-05");

    // Stage 3 -> Stage 4 (interval 14 days)
    const review4 = calculateNextReview(3, true, baseDate);
    expect(review4.nextStage).toBe(4);
    const date4 = new Date(review4.nextReviewAt!);
    expect(date4.toISOString().slice(0, 10)).toBe("2026-12-12");

    // Stage 4 -> Stage 5 (interval 30 days)
    const review5 = calculateNextReview(4, true, baseDate);
    expect(review5.nextStage).toBe(5);
    const date5 = new Date(review5.nextReviewAt!);
    expect(date5.toISOString().slice(0, 10)).toBe("2026-12-28");
  });

  it("should reset interval to 1 day if forgotten", () => {
    const baseDate = new Date("2026-11-28T10:00:00Z");
    const review = calculateNextReview(4, false, baseDate);
    expect(review.nextStage).toBe(1);
    const date = new Date(review.nextReviewAt!);
    expect(date.toISOString().slice(0, 10)).toBe("2026-11-29");
  });
});
