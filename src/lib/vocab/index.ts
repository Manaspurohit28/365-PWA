import { SEED_VOCABULARY_WORDS, VocabularyWord } from "./seed-words";
import { getDayNumber, parseDateParts } from "@/lib/date-utils";
import { SPACING_INTERVALS_DAYS, START_DATE } from "@/lib/constants";
import { VocabularyProgress } from "@/types";

export { SEED_VOCABULARY_WORDS };
export type { VocabularyWord };

/**
 * Maps day_number (1 to 365) to word.
 */
const WORDS_BY_DAY = new Map<number, VocabularyWord>(
  SEED_VOCABULARY_WORDS.map((w) => [w.day_number, w])
);

/**
 * Deterministically returns the vocabulary word assigned to a given date string (YYYY-MM-DD).
 * Within 2026-11-28 to 2027-11-27, each date has a unique, stable word (Days 1 to 365).
 * For dates outside this range, a deterministic hash formula cycles through the 365 words cleanly.
 */
export function getWordForDate(dateStr: string, startDate: string = START_DATE): VocabularyWord {
  const dayNum = getDayNumber(dateStr, startDate);
  if (dayNum >= 1 && dayNum <= 365) {
    const word = WORDS_BY_DAY.get(dayNum);
    if (word) return word;
  }

  // Deterministic fallback for dates outside 365 range
  const { year, month, day } = parseDateParts(dateStr);
  const hash = Math.abs(year * 1000 + month * 50 + day);
  const mappedDay = (hash % 365) + 1;
  return WORDS_BY_DAY.get(mappedDay) ?? SEED_VOCABULARY_WORDS[0];
}

/**
 * Returns word for day number (1 to 365).
 */
export function getWordForDayNumber(dayNumber: number): VocabularyWord {
  const normalized = Math.max(1, Math.min(365, dayNumber));
  return WORDS_BY_DAY.get(normalized) ?? SEED_VOCABULARY_WORDS[0];
}

/**
 * Calculates next review timestamp using spaced repetition (1, 3, 7, 14, 30 days).
 */
export function calculateNextReview(
  currentStage: number,
  remembered: boolean,
  baseDate: Date = new Date()
): { nextStage: number; nextReviewAt: string | null } {
  if (!remembered) {
    // Reset to stage 1 (1 day interval) on failure
    const nextDate = new Date(baseDate.getTime() + 1 * 24 * 60 * 60 * 1000);
    return {
      nextStage: 1,
      nextReviewAt: nextDate.toISOString(),
    };
  }

  // If remembered, advance to next stage
  const nextStage = Math.min(currentStage + 1, SPACING_INTERVALS_DAYS.length + 1);
  if (nextStage > SPACING_INTERVALS_DAYS.length) {
    // Stage 6 means Mastered (no urgent review needed, review in 60 days)
    const masteredDate = new Date(baseDate.getTime() + 60 * 24 * 60 * 60 * 1000);
    return {
      nextStage: 6,
      nextReviewAt: masteredDate.toISOString(),
    };
  }

  const intervalDays = SPACING_INTERVALS_DAYS[nextStage - 1];
  const nextDate = new Date(baseDate.getTime() + intervalDays * 24 * 60 * 60 * 1000);

  return {
    nextStage,
    nextReviewAt: nextDate.toISOString(),
  };
}

/**
 * Checks if a vocabulary word is due for spaced repetition review today.
 */
export function isReviewDue(progress: VocabularyProgress | undefined): boolean {
  if (!progress || !progress.is_learned || !progress.next_review_at) {
    return false;
  }
  const reviewTime = new Date(progress.next_review_at).getTime();
  const now = Date.now();
  return reviewTime <= now;
}
