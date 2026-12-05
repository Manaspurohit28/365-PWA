"use client";

import { useEffect, useState, useMemo } from "react";
import { repository } from "@/lib/db/repository";
import { DailyEntry, VocabularyProgress } from "@/types";
import { getAllTrackingDates, getTodayDateString } from "@/lib/date-utils";
import { calculateStreaks } from "@/lib/completion";
import { DEFAULT_TIMEZONE, START_DATE } from "@/lib/constants";
import { isReviewDue } from "@/lib/vocab";
import { ProgressRing } from "@/components/ui/ProgressRing";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  BarChart3,
  Flame,
  Trophy,
  GraduationCap,
  BookOpen,
  Dumbbell,
  Briefcase,
} from "lucide-react";
import { clsx } from "clsx";

export function InsightsView() {
  const [entries, setEntries] = useState<DailyEntry[]>([]);
  const [vocabProgress, setVocabProgress] = useState<VocabularyProgress[]>([]);
  const [timezone, setTimezone] = useState<string>(DEFAULT_TIMEZONE);
  const [startDate, setStartDate] = useState<string>(START_DATE);
  const [todayStr, setTodayStr] = useState<string>(START_DATE);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [trendMode, setTrendMode] = useState<"weekly" | "monthly">("weekly");

  const allDates = useMemo(() => getAllTrackingDates(startDate), [startDate]);

  useEffect(() => {
    let mounted = true;
    repository.getProfile().then((p) => {
      if (!mounted) return;
      const tz = p?.timezone || DEFAULT_TIMEZONE;
      setTimezone(tz);
      if (p?.start_date) {
        setStartDate(p.start_date);
      }
      setTodayStr(getTodayDateString(tz));
    });

    Promise.all([
      repository.getAllEntries(),
      repository.getAllVocabularyProgress(),
    ]).then(([eList, vList]) => {
      if (!mounted) return;
      setEntries(eList);
      setVocabProgress(vList);
      setIsLoading(false);
    });

    return () => {
      mounted = false;
    };
  }, []);

  const entriesMap = useMemo(() => {
    const map: Record<string, DailyEntry> = {};
    entries.forEach((e) => {
      map[e.entry_date] = e;
    });
    return map;
  }, [entries]);

  const streakStats = useMemo(() => {
    return calculateStreaks(entriesMap, allDates, todayStr, 60);
  }, [entriesMap, allDates, todayStr]);

  const elapsedDates = useMemo(() => {
    return allDates.filter((d) => d <= todayStr);
  }, [allDates, todayStr]);

  const metrics = useMemo(() => {
    let totalCompleted = 0;
    let workoutDoneCount = 0;
    let workoutRestCount = 0;
    let dietFollowedCount = 0;
    let dietPartialCount = 0;
    let catMinutesTotal = 0;
    const catSections: Record<string, number> = {
      Quant: 0,
      DILR: 0,
      VARC: 0,
      "Mock/Analysis": 0,
      Multiple: 0,
    };
    let workCompletedCount = 0;
    let workLeaveOrWeekendCount = 0;
    let readingMinutesTotal = 0;
    let readingPagesTotal = 0;
    let nofapMaintainedCount = 0;
    let totalScoreSum = 0;

    entries.forEach((e) => {
      if (e.completion_percentage >= 70) totalCompleted++;
      totalScoreSum += e.completion_percentage;

      if (e.workout_status === "done") workoutDoneCount++;
      if (e.workout_status === "rest_day") workoutRestCount++;

      if (e.diet_status === "followed") dietFollowedCount++;
      if (e.diet_status === "partially_followed") dietPartialCount++;

      catMinutesTotal += e.cat_study_minutes || 0;
      if (
        e.cat_study_section &&
        catSections[e.cat_study_section] !== undefined
      ) {
        catSections[e.cat_study_section] += e.cat_study_minutes || 0;
      }

      if (e.work_status === "completed") workCompletedCount++;
      if (
        e.work_status === "leave" ||
        e.work_status === "weekend" ||
        e.work_status === "not_scheduled"
      ) {
        workLeaveOrWeekendCount++;
      }

      readingMinutesTotal += e.reading_minutes || 0;
      readingPagesTotal += e.reading_pages || 0;

      if (e.nofap_status === "maintained") nofapMaintainedCount++;
    });

    const averageCompletion =
      elapsedDates.length > 0 ? totalScoreSum / elapsedDates.length : 0;
    const vocabLearnedCount = vocabProgress.filter((v) => v.is_learned).length;
    const vocabDueCount = vocabProgress.filter((v) => isReviewDue(v)).length;

    return {
      totalCompleted,
      averageCompletion: Math.round(averageCompletion * 10) / 10,
      workoutDoneCount,
      workoutRestCount,
      dietFollowedCount,
      dietPartialCount,
      catHoursTotal: Math.round((catMinutesTotal / 60) * 10) / 10,
      catSections,
      workCompletedCount,
      workLeaveOrWeekendCount,
      readingHoursTotal: Math.round((readingMinutesTotal / 60) * 10) / 10,
      readingPagesTotal,
      nofapMaintainedCount,
      vocabLearnedCount,
      vocabDueCount,
    };
  }, [entries, elapsedDates, vocabProgress]);

  // Weekly Trend: Last 7 days
  const last7Days = useMemo(() => {
    const idx = allDates.indexOf(todayStr);
    if (idx === -1) return [];
    const startIdx = Math.max(0, idx - 6);
    return allDates.slice(startIdx, idx + 1).map((d) => {
      const e = entriesMap[d];
      return {
        label: d.slice(5),
        percentage: e?.completion_percentage || 0,
      };
    });
  }, [allDates, todayStr, entriesMap]);

  // Monthly Trend: Aggregated by YYYY-MM
  const monthlyTrend = useMemo(() => {
    const monthBuckets: Record<string, { sum: number; count: number }> = {};
    elapsedDates.forEach((d) => {
      const ym = d.slice(0, 7);
      if (!monthBuckets[ym]) monthBuckets[ym] = { sum: 0, count: 0 };
      monthBuckets[ym].sum += entriesMap[d]?.completion_percentage || 0;
      monthBuckets[ym].count += 1;
    });
    return Object.entries(monthBuckets)
      .slice(-6)
      .map(([ym, data]) => ({
        label: ym.slice(2),
        percentage:
          data.count > 0 ? Math.round((data.sum / data.count) * 10) / 10 : 0,
      }));
  }, [elapsedDates, entriesMap]);

  const activeChartData = trendMode === "weekly" ? last7Days : monthlyTrend;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-44 w-full rounded-2xl" />
        <Skeleton className="h-56 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header & Top KPIs */}
      <section className="rounded-2xl border border-[#E6E4DD] bg-white p-5 sm:p-6 shadow-xs dark:border-[#2A2B30] dark:bg-[#18191C]">
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-[#3B6E8C] dark:text-[#5B93B5]" />
              <h2 className="text-xl font-semibold tracking-tight text-[#1C1C1E] dark:text-[#F2F2F7]">
                Insights &amp; Analytics
              </h2>
            </div>
            <p className="text-xs text-[#6E6D68] dark:text-[#98989F] mt-1">
              Honest statistics across {elapsedDates.length} elapsed days. Rest days &amp; leaves are never penalized.
            </p>
          </div>
          <ProgressRing
            percentage={metrics.averageCompletion}
            size={76}
            strokeWidth={6}
            sublabel="avg"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-5">
          <div className="rounded-xl border border-[#E6E4DD]/80 bg-[#FAF9F6] p-3.5 dark:border-[#2A2B30] dark:bg-[#111214]">
            <span className="text-[11px] font-medium text-[#6E6D68] dark:text-[#98989F] flex items-center gap-1">
              <Flame className="h-3.5 w-3.5 text-[#B87324] dark:text-[#D9913B]" />{" "}
              Current Streak
            </span>
            <span className="text-2xl font-semibold tabular-nums text-[#1C1C1E] dark:text-[#F2F2F7] mt-1 block">
              {streakStats.currentStreak} Days
            </span>
            <span className="text-[10px] text-[#8E8D87] dark:text-[#6E6D75]">
              threshold &ge; 60%
            </span>
          </div>

          <div className="rounded-xl border border-[#E6E4DD]/80 bg-[#FAF9F6] p-3.5 dark:border-[#2A2B30] dark:bg-[#111214]">
            <span className="text-[11px] font-medium text-[#6E6D68] dark:text-[#98989F] flex items-center gap-1">
              <Trophy className="h-3.5 w-3.5 text-[#2E7D5B] dark:text-[#3E9C73]" />{" "}
              Longest Streak
            </span>
            <span className="text-2xl font-semibold tabular-nums text-[#1C1C1E] dark:text-[#F2F2F7] mt-1 block">
              {streakStats.longestStreak} Days
            </span>
            <span className="text-[10px] text-[#8E8D87] dark:text-[#6E6D75]">
              personal best
            </span>
          </div>

          <div className="col-span-2 sm:col-span-1 rounded-xl border border-[#E6E4DD]/80 bg-[#FAF9F6] p-3.5 dark:border-[#2A2B30] dark:bg-[#111214]">
            <span className="text-[11px] font-medium text-[#6E6D68] dark:text-[#98989F] flex items-center gap-1">
              <GraduationCap className="h-3.5 w-3.5 text-[#3B6E8C] dark:text-[#5B93B5]" />{" "}
              CAT Study Time
            </span>
            <span className="text-2xl font-semibold tabular-nums text-[#1C1C1E] dark:text-[#F2F2F7] mt-1 block">
              {metrics.catHoursTotal} hrs
            </span>
            <span className="text-[10px] text-[#8E8D87] dark:text-[#6E6D75]">
              focused preparation
            </span>
          </div>
        </div>
      </section>

      {/* Weekly / Monthly Trend Bar Chart */}
      <section className="rounded-2xl border border-[#E6E4DD] bg-white p-5 sm:p-6 shadow-xs dark:border-[#2A2B30] dark:bg-[#18191C]">
        <div className="flex items-center justify-between gap-2 mb-4">
          <h3 className="text-sm font-semibold text-[#1C1C1E] dark:text-[#F2F2F7]">
            Completion Trend
          </h3>
          <div className="inline-flex rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] p-0.5 dark:border-[#2A2B30] dark:bg-[#111214]">
            <button
              onClick={() => setTrendMode("weekly")}
              className={clsx(
                "px-3 py-1 rounded-lg text-xs font-medium transition",
                trendMode === "weekly"
                  ? "bg-white text-[#1C1C1E] shadow-xs dark:bg-[#222327] dark:text-[#F2F2F7]"
                  : "text-[#6E6D68] dark:text-[#98989F]"
              )}
            >
              7 Days
            </button>
            <button
              onClick={() => setTrendMode("monthly")}
              className={clsx(
                "px-3 py-1 rounded-lg text-xs font-medium transition",
                trendMode === "monthly"
                  ? "bg-white text-[#1C1C1E] shadow-xs dark:bg-[#222327] dark:text-[#F2F2F7]"
                  : "text-[#6E6D68] dark:text-[#98989F]"
              )}
            >
              Monthly
            </button>
          </div>
        </div>

        <div className="flex items-end justify-between gap-2 sm:gap-3 h-40 pt-6 px-1">
          {activeChartData.map((d) => (
            <div
              key={d.label}
              className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end"
            >
              <span className="text-[10px] font-semibold tabular-nums text-[#6E6D68] dark:text-[#98989F]">
                {d.percentage.toFixed(0)}%
              </span>
              <div className="w-full max-w-[38px] bg-[#F2F0EA] dark:bg-[#222327] rounded-t-lg overflow-hidden h-full flex items-end">
                <div
                  className={clsx(
                    "w-full transition-all duration-500 rounded-t-md",
                    d.percentage >= 70
                      ? "bg-[#2E7D5B] dark:bg-[#3E9C73]"
                      : d.percentage > 0
                      ? "bg-[#E5B87E] dark:bg-[#D9913B]"
                      : "bg-transparent"
                  )}
                  style={{ height: `${Math.max(6, d.percentage)}%` }}
                />
              </div>
              <span className="text-[10px] text-[#8E8D87] dark:text-[#6E6D75] font-mono tabular-nums">
                {d.label}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Breakdown by Habit */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* CAT Prep Distribution */}
        <div className="rounded-2xl border border-[#E6E4DD] bg-white p-5 shadow-xs dark:border-[#2A2B30] dark:bg-[#18191C]">
          <div className="flex items-center gap-2 mb-3.5">
            <GraduationCap className="h-4 w-4 text-[#3B6E8C] dark:text-[#5B93B5]" />
            <h4 className="text-sm font-semibold text-[#1C1C1E] dark:text-[#F2F2F7]">
              CAT Section Distribution
            </h4>
          </div>
          <div className="space-y-2.5 text-xs">
            {Object.entries(metrics.catSections).map(([sec, mins]) => {
              const hours = Math.round((mins / 60) * 10) / 10;
              const totalMins = metrics.catHoursTotal * 60 || 1;
              const share = Math.round((mins / totalMins) * 100);
              return (
                <div key={sec}>
                  <div className="flex justify-between text-[#6E6D68] dark:text-[#98989F] mb-1">
                    <span>{sec}</span>
                    <span className="font-semibold tabular-nums text-[#1C1C1E] dark:text-[#F2F2F7]">
                      {hours} hrs ({share}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-[#F2F0EA] rounded-full dark:bg-[#222327] overflow-hidden">
                    <div
                      className="h-full bg-[#3B6E8C] dark:bg-[#5B93B5] rounded-full transition-all duration-500"
                      style={{ width: `${share}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Reading & Vocabulary */}
        <div className="rounded-2xl border border-[#E6E4DD] bg-white p-5 shadow-xs dark:border-[#2A2B30] dark:bg-[#18191C]">
          <div className="flex items-center gap-2 mb-3.5">
            <BookOpen className="h-4 w-4 text-[#2E7D5B] dark:text-[#3E9C73]" />
            <h4 className="text-sm font-semibold text-[#1C1C1E] dark:text-[#F2F2F7]">
              Reading &amp; Vocabulary
            </h4>
          </div>
          <div className="space-y-3 text-xs">
            <div className="flex justify-between items-center py-1.5 border-b border-[#F2F0EA] dark:border-[#222327]">
              <span className="text-[#6E6D68] dark:text-[#98989F]">
                Total Reading Pages
              </span>
              <span className="font-semibold tabular-nums text-[#1C1C1E] dark:text-[#F2F2F7]">
                {metrics.readingPagesTotal} pages
              </span>
            </div>
            <div className="flex justify-between items-center py-1.5 border-b border-[#F2F0EA] dark:border-[#222327]">
              <span className="text-[#6E6D68] dark:text-[#98989F]">
                Total Reading Hours
              </span>
              <span className="font-semibold tabular-nums text-[#1C1C1E] dark:text-[#F2F2F7]">
                {metrics.readingHoursTotal} hrs
              </span>
            </div>
            <div className="flex justify-between items-center py-1.5 border-b border-[#F2F0EA] dark:border-[#222327]">
              <span className="text-[#6E6D68] dark:text-[#98989F]">
                Vocabulary Learned
              </span>
              <span className="font-semibold tabular-nums text-[#2E7D5B] dark:text-[#3E9C73]">
                {metrics.vocabLearnedCount} / 365
              </span>
            </div>
            <div className="flex justify-between items-center py-1">
              <span className="text-[#6E6D68] dark:text-[#98989F]">
                Spaced Reviews Due
              </span>
              <span className="font-semibold tabular-nums text-[#B87324] dark:text-[#D9913B]">
                {metrics.vocabDueCount} due
              </span>
            </div>
          </div>
        </div>

        {/* Fitness & Nutrition */}
        <div className="rounded-2xl border border-[#E6E4DD] bg-white p-5 shadow-xs dark:border-[#2A2B30] dark:bg-[#18191C]">
          <div className="flex items-center gap-2 mb-3.5">
            <Dumbbell className="h-4 w-4 text-[#B87324] dark:text-[#D9913B]" />
            <h4 className="text-sm font-semibold text-[#1C1C1E] dark:text-[#F2F2F7]">
              Fitness &amp; Recovery
            </h4>
          </div>
          <div className="space-y-3 text-xs">
            <div className="flex justify-between items-center py-1.5 border-b border-[#F2F0EA] dark:border-[#222327]">
              <span className="text-[#6E6D68] dark:text-[#98989F]">
                Workouts Executed
              </span>
              <span className="font-semibold tabular-nums text-[#1C1C1E] dark:text-[#F2F2F7]">
                {metrics.workoutDoneCount} sessions
              </span>
            </div>
            <div className="flex justify-between items-center py-1.5 border-b border-[#F2F0EA] dark:border-[#222327]">
              <span className="text-[#6E6D68] dark:text-[#98989F]">
                Planned Rest Days
              </span>
              <span className="font-semibold tabular-nums text-[#6E6D68] dark:text-[#98989F]">
                {metrics.workoutRestCount} days (N/A)
              </span>
            </div>
            <div className="flex justify-between items-center py-1">
              <span className="text-[#6E6D68] dark:text-[#98989F]">
                Diet Adherence
              </span>
              <span className="font-semibold tabular-nums text-[#2E7D5B] dark:text-[#3E9C73]">
                {metrics.dietFollowedCount} full, {metrics.dietPartialCount}{" "}
                partial
              </span>
            </div>
          </div>
        </div>

        {/* Work & Personal Discipline */}
        <div className="rounded-2xl border border-[#E6E4DD] bg-white p-5 shadow-xs dark:border-[#2A2B30] dark:bg-[#18191C]">
          <div className="flex items-center gap-2 mb-3.5">
            <Briefcase className="h-4 w-4 text-[#6E6D68] dark:text-[#98989F]" />
            <h4 className="text-sm font-semibold text-[#1C1C1E] dark:text-[#F2F2F7]">
              Work &amp; Personal Discipline
            </h4>
          </div>
          <div className="space-y-3 text-xs">
            <div className="flex justify-between items-center py-1.5 border-b border-[#F2F0EA] dark:border-[#222327]">
              <span className="text-[#6E6D68] dark:text-[#98989F]">
                Office Work Completed
              </span>
              <span className="font-semibold tabular-nums text-[#1C1C1E] dark:text-[#F2F2F7]">
                {metrics.workCompletedCount} days
              </span>
            </div>
            <div className="flex justify-between items-center py-1.5 border-b border-[#F2F0EA] dark:border-[#222327]">
              <span className="text-[#6E6D68] dark:text-[#98989F]">
                Leaves / Weekends (N/A)
              </span>
              <span className="font-semibold tabular-nums text-[#6E6D68] dark:text-[#98989F]">
                {metrics.workLeaveOrWeekendCount} days
              </span>
            </div>
            <div className="flex justify-between items-center py-1">
              <span className="text-[#6E6D68] dark:text-[#98989F]">
                Discipline Goal Maintained
              </span>
              <span className="font-semibold tabular-nums text-[#3B6E8C] dark:text-[#5B93B5]">
                {metrics.nofapMaintainedCount} recorded days
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
