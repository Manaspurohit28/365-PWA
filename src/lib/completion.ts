import { DailyEntry } from "@/types";

export interface HabitEvaluation {
  applicable: boolean;
  score: number; // 0 to 1
  label: string;
  isRestOrNA: boolean;
}

export interface DailyScoringResult {
  completionPercentage: number;
  totalApplicableHabits: number;
  completedCount: number;
  habits: {
    workout: HabitEvaluation;
    diet: HabitEvaluation;
    catStudy: HabitEvaluation;
    work: HabitEvaluation;
    reading: HabitEvaluation;
    nofap: HabitEvaluation;
  };
  explanation: string;
}

/**
 * Calculates fair completion percentage for a daily entry.
 * Rest days, leaves, weekends, unscheduled work days, and 'prefer_not_to_record'
 * are treated as non-applicable (N/A) and are NOT penalized.
 */
export function calculateDailyCompletion(entry: Partial<DailyEntry>): DailyScoringResult {
  // 1. Workout
  let workoutEval: HabitEvaluation;
  if (entry.workout_status === 'done') {
    workoutEval = { applicable: true, score: 1.0, label: 'Workout Completed', isRestOrNA: false };
  } else if (entry.workout_status === 'rest_day') {
    // Rest day is recognized as deliberate recovery, not a penalty
    workoutEval = { applicable: false, score: 1.0, label: 'Rest Day (N/A)', isRestOrNA: true };
  } else {
    workoutEval = { applicable: true, score: 0.0, label: 'Not Done', isRestOrNA: false };
  }

  // 2. Diet
  let dietEval: HabitEvaluation;
  if (entry.diet_status === 'followed') {
    dietEval = { applicable: true, score: 1.0, label: 'Diet Followed', isRestOrNA: false };
  } else if (entry.diet_status === 'partially_followed') {
    dietEval = { applicable: true, score: 0.5, label: 'Partially Followed (50%)', isRestOrNA: false };
  } else {
    dietEval = { applicable: true, score: 0.0, label: 'Not Followed', isRestOrNA: false };
  }

  // 3. CAT Study
  let catEval: HabitEvaluation;
  if (entry.cat_study_status === 'done' || (entry.cat_study_minutes ?? 0) > 0) {
    catEval = { applicable: true, score: 1.0, label: 'Study Done', isRestOrNA: false };
  } else {
    catEval = { applicable: true, score: 0.0, label: 'Not Done', isRestOrNA: false };
  }

  // 4. Office / Work
  let workEval: HabitEvaluation;
  if (entry.work_status === 'completed') {
    workEval = { applicable: true, score: 1.0, label: 'Work Completed', isRestOrNA: false };
  } else if (
    entry.work_status === 'leave' ||
    entry.work_status === 'weekend' ||
    entry.work_status === 'not_scheduled'
  ) {
    // Non-work days are legitimate N/A
    workEval = { applicable: false, score: 1.0, label: `${entry.work_status} (N/A)`, isRestOrNA: true };
  } else {
    workEval = { applicable: true, score: 0.0, label: 'Not Done', isRestOrNA: false };
  }

  // 5. Reading
  let readingEval: HabitEvaluation;
  if (entry.reading_status === 'done' || (entry.reading_minutes ?? 0) > 0 || (entry.reading_pages ?? 0) > 0) {
    readingEval = { applicable: true, score: 1.0, label: 'Reading Done', isRestOrNA: false };
  } else {
    readingEval = { applicable: true, score: 0.0, label: 'Not Done', isRestOrNA: false };
  }

  // 6. Personal NoFap (Private & Optional)
  let nofapEval: HabitEvaluation;
  if (entry.nofap_status === 'maintained') {
    nofapEval = { applicable: true, score: 1.0, label: 'Goal Maintained', isRestOrNA: false };
  } else if (entry.nofap_status === 'not_maintained') {
    nofapEval = { applicable: true, score: 0.0, label: 'Reset (Not Penalizing Streak)', isRestOrNA: false };
  } else {
    // 'prefer_not_to_record' is completely excluded from denominator
    nofapEval = { applicable: false, score: 1.0, label: 'Not Recorded (N/A)', isRestOrNA: true };
  }

  const allHabits = [workoutEval, dietEval, catEval, workEval, readingEval, nofapEval];
  const applicableHabits = allHabits.filter((h) => h.applicable);
  const earnedScore = applicableHabits.reduce((acc, h) => acc + h.score, 0);

  let percentage = 0;
  if (applicableHabits.length > 0) {
    percentage = Math.round((earnedScore / applicableHabits.length) * 100 * 10) / 10;
  } else {
    percentage = 100;
  }

  const completedCount = applicableHabits.filter((h) => h.score >= 1.0).length;
  const naCount = allHabits.filter((h) => !h.applicable).length;

  const explanation = `${earnedScore.toFixed(1)} / ${applicableHabits.length} applicable habits completed (${naCount} scheduled rest / N/A excluded).`;

  return {
    completionPercentage: Math.min(100, Math.max(0, percentage)),
    totalApplicableHabits: applicableHabits.length,
    completedCount,
    habits: {
      workout: workoutEval,
      diet: dietEval,
      catStudy: catEval,
      work: workEval,
      reading: readingEval,
      nofap: nofapEval,
    },
    explanation,
  };
}

/**
 * Calculates current and longest streak of days with >= threshold completion (e.g. 70%).
 * Only evaluates days that have ended or today if filled.
 */
export function calculateStreaks(
  entriesByDate: Record<string, DailyEntry>,
  allDates: string[],
  todayStr: string,
  threshold: number = 60
): { currentStreak: number; longestStreak: number; activeDaysCount: number } {
  let currentStreak = 0;
  let longestStreak = 0;
  let runningStreak = 0;
  let activeDaysCount = 0;

  for (const date of allDates) {
    // If date is in the future, stop running streak calculation
    if (date > todayStr) {
      break;
    }

    const entry = entriesByDate[date];
    const isCompleted = entry && entry.completion_percentage >= threshold;

    if (isCompleted) {
      runningStreak++;
      activeDaysCount++;
      if (runningStreak > longestStreak) {
        longestStreak = runningStreak;
      }
    } else {
      // If it's today and not yet completed, don't break the streak if yesterday was completed
      if (date === todayStr) {
        // Today is still ongoing
      } else {
        runningStreak = 0;
      }
    }
  }

  // Calculate current streak ending at today or yesterday
  let idx = allDates.indexOf(todayStr);
  if (idx !== -1) {
    const todayEntry = entriesByDate[todayStr];
    if (todayEntry && todayEntry.completion_percentage >= threshold) {
      // streak includes today
      while (idx >= 0) {
        const d = allDates[idx];
        const e = entriesByDate[d];
        if (e && e.completion_percentage >= threshold) {
          currentStreak++;
          idx--;
        } else {
          break;
        }
      }
    } else {
      // Check from yesterday backwards
      idx--;
      while (idx >= 0) {
        const d = allDates[idx];
        const e = entriesByDate[d];
        if (e && e.completion_percentage >= threshold) {
          currentStreak++;
          idx--;
        } else {
          break;
        }
      }
    }
  }

  return {
    currentStreak,
    longestStreak,
    activeDaysCount,
  };
}
