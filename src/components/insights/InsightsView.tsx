"use client";

import { useEffect, useState, useMemo } from "react";
import { repository } from "@/lib/db/repository";
import { DailyEntry, VocabularyProgress } from "@/types";
import { getAllTrackingDates, getTodayDateString } from "@/lib/date-utils";
import { calculateStreaks } from "@/lib/completion";
import { DEFAULT_TIMEZONE, TOTAL_DAYS } from "@/lib/constants";
import { isReviewDue } from "@/lib/vocab";
import { 
  BarChart3, 
  Flame, 
  Trophy, 
  GraduationCap, 
  BookOpen, 
  Dumbbell, 
  Utensils, 
  Briefcase, 
  ShieldCheck, 
  Calendar,
  Clock,
  Info
} from "lucide-react";
import { clsx } from "clsx";

export function InsightsView() {
  const [entries, setEntries] = useState<DailyEntry[]>([]);
  const [vocabProgress, setVocabProgress] = useState<VocabularyProgress[]>([]);
  const [timezone, setTimezone] = useState<string>(DEFAULT_TIMEZONE);
  const [todayStr, setTodayStr] = useState<string>("2026-11-28");
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const allDates = getAllTrackingDates();

  useEffect(() => {
    let mounted = true;
    repository.getProfile().then((p) => {
      if (!mounted) return;
      const tz = p?.timezone || DEFAULT_TIMEZONE;
      setTimezone(tz);
      setTodayStr(getTodayDateString(tz));
    });

    Promise.all([repository.getAllEntries(), repository.getAllVocabularyProgress()]).then(
      ([eList, vList]) => {
        if (!mounted) return;
        setEntries(eList);
        setVocabProgress(vList);
        setIsLoading(false);
      }
    );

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

  // Streaks calculation
  const streakStats = useMemo(() => {
    return calculateStreaks(entriesMap, allDates, todayStr, 60);
  }, [entriesMap, allDates, todayStr]);

  // Past dates passed so far
  const elapsedDates = useMemo(() => {
    return allDates.filter((d) => d <= todayStr);
  }, [allDates, todayStr]);

  // Aggregate Metrics
  const metrics = useMemo(() => {
    let totalCompleted = 0;
    let workoutDoneCount = 0;
    let workoutRestCount = 0;
    let dietFollowedCount = 0;
    let dietPartialCount = 0;
    let catMinutesTotal = 0;
    const catSections: Record<string, number> = { Quant: 0, DILR: 0, VARC: 0, "Mock/Analysis": 0, Multiple: 0 };
    let workCompletedCount = 0;
    let workLeaveOrWeekendCount = 0;
    let readingMinutesTotal = 0;
    let readingPagesTotal = 0;
    let nofapMaintainedCount = 0;
    let totalScoreSum = 0;

    entries.forEach((e) => {
      if (e.completion_percentage >= 70) totalCompleted++;
      totalScoreSum += e.completion_percentage;

      // Workout
      if (e.workout_status === "done") workoutDoneCount++;
      if (e.workout_status === "rest_day") workoutRestCount++;

      // Diet
      if (e.diet_status === "followed") dietFollowedCount++;
      if (e.diet_status === "partially_followed") dietPartialCount++;

      // CAT
      catMinutesTotal += e.cat_study_minutes || 0;
      if (e.cat_study_section && catSections[e.cat_study_section] !== undefined) {
        catSections[e.cat_study_section] += e.cat_study_minutes || 0;
      }

      // Work
      if (e.work_status === "completed") workCompletedCount++;
      if (e.work_status === "leave" || e.work_status === "weekend" || e.work_status === "not_scheduled") {
        workLeaveOrWeekendCount++;
      }

      // Reading
      readingMinutesTotal += e.reading_minutes || 0;
      readingPagesTotal += e.reading_pages || 0;

      // NoFap
      if (e.nofap_status === "maintained") nofapMaintainedCount++;
    });

    const averageCompletion = elapsedDates.length > 0 ? totalScoreSum / elapsedDates.length : 0;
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
        date: d,
        dayNum: e?.day_number || d.slice(5),
        percentage: e?.completion_percentage || 0,
      };
    });
  }, [allDates, todayStr, entriesMap]);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/90">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Insights & Analytics
          </h2>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Honest, transparent statistics. Rest days and scheduled non-work days are never penalized.
        </p>

        {/* Top KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
          <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
              Overall Completion
            </span>
            <span className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-0.5 block">
              {metrics.averageCompletion}%
            </span>
            <span className="text-[10px] text-slate-400">across {elapsedDates.length} elapsed days</span>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <Flame className="h-3.5 w-3.5 text-amber-500" /> Current Streak
            </span>
            <span className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-0.5 block">
              {streakStats.currentStreak} Days
            </span>
            <span className="text-[10px] text-slate-400">threshold ≥ 60%</span>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <Trophy className="h-3.5 w-3.5 text-emerald-500" /> Longest Streak
            </span>
            <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 block">
              {streakStats.longestStreak} Days
            </span>
            <span className="text-[10px] text-slate-400">personal best</span>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <GraduationCap className="h-3.5 w-3.5 text-indigo-500" /> CAT Study Time
            </span>
            <span className="text-2xl font-bold text-indigo-600 dark:text-indigo-400 mt-0.5 block">
              {metrics.catHoursTotal} hrs
            </span>
            <span className="text-[10px] text-slate-400">focused prep</span>
          </div>
        </div>
      </div>

      {/* Weekly Trend Bar Chart */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/90">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
          Last 7 Days Trend
        </h3>
        <div className="flex items-end justify-between gap-2 h-36 pt-6 px-2">
          {last7Days.map((d) => (
            <div key={d.date} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
              <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-400">
                {d.percentage.toFixed(0)}%
              </span>
              <div className="w-full max-w-[36px] bg-slate-100 dark:bg-slate-800 rounded-t-lg overflow-hidden h-full flex items-end">
                <div
                  className={clsx(
                    "w-full transition-all duration-500",
                    d.percentage >= 70 ? "bg-emerald-500" : d.percentage > 0 ? "bg-amber-400" : "bg-slate-200 dark:bg-slate-700"
                  )}
                  style={{ height: `${Math.max(8, d.percentage)}%` }}
                />
              </div>
              <span className="text-[10px] text-slate-400 font-mono">
                {d.date.slice(5)}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Breakdown by Habit */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* CAT Prep Detailed Breakdown */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 mb-3">
            <GraduationCap className="h-4 w-4 text-indigo-500" />
            <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              CAT Section Distribution
            </h4>
          </div>
          <div className="space-y-2 text-xs">
            {Object.entries(metrics.catSections).map(([sec, mins]) => {
              const hours = Math.round((mins / 60) * 10) / 10;
              const totalMins = metrics.catHoursTotal * 60 || 1;
              const share = Math.round((mins / totalMins) * 100);
              return (
                <div key={sec}>
                  <div className="flex justify-between text-slate-600 dark:text-slate-400 mb-0.5">
                    <span>{sec}</span>
                    <span className="font-semibold text-slate-900 dark:text-slate-200">
                      {hours} hrs ({share}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-100 rounded-full dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-indigo-500 rounded-full"
                      style={{ width: `${share}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Reading & Vocabulary Breakdown */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 mb-3">
            <BookOpen className="h-4 w-4 text-teal-500" />
            <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Reading & Vocabulary
            </h4>
          </div>
          <div className="space-y-3 text-xs">
            <div className="flex justify-between items-center py-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-600 dark:text-slate-400">Total Reading Pages</span>
              <span className="font-bold text-slate-900 dark:text-slate-100">
                {metrics.readingPagesTotal} pages
              </span>
            </div>
            <div className="flex justify-between items-center py-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-600 dark:text-slate-400">Total Reading Hours</span>
              <span className="font-bold text-slate-900 dark:text-slate-100">
                {metrics.readingHoursTotal} hrs
              </span>
            </div>
            <div className="flex justify-between items-center py-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-600 dark:text-slate-400">Vocabulary Words Learned</span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400">
                {metrics.vocabLearnedCount} / 365
              </span>
            </div>
            <div className="flex justify-between items-center py-1">
              <span className="text-slate-600 dark:text-slate-400">Spaced Reviews Pending</span>
              <span className="font-bold text-amber-600 dark:text-amber-400">
                {metrics.vocabDueCount} due
              </span>
            </div>
          </div>
        </div>

        {/* Physical Health & Nutrition */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 mb-3">
            <Dumbbell className="h-4 w-4 text-orange-500" />
            <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Fitness & Recovery
            </h4>
          </div>
          <div className="space-y-3 text-xs">
            <div className="flex justify-between items-center py-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-600 dark:text-slate-400">Workouts Executed</span>
              <span className="font-bold text-slate-900 dark:text-slate-100">
                {metrics.workoutDoneCount} sessions
              </span>
            </div>
            <div className="flex justify-between items-center py-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-600 dark:text-slate-400">Planned Rest Days Taken</span>
              <span className="font-bold text-slate-700 dark:text-slate-300">
                {metrics.workoutRestCount} days (N/A)
              </span>
            </div>
            <div className="flex justify-between items-center py-1">
              <span className="text-slate-600 dark:text-slate-400">Diet Adherence</span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400">
                {metrics.dietFollowedCount} full, {metrics.dietPartialCount} partial
              </span>
            </div>
          </div>
        </div>

        {/* Work & Personal Discipline */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 mb-3">
            <Briefcase className="h-4 w-4 text-sky-500" />
            <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Work & Personal Discipline
            </h4>
          </div>
          <div className="space-y-3 text-xs">
            <div className="flex justify-between items-center py-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-600 dark:text-slate-400">Office Work Completed</span>
              <span className="font-bold text-slate-900 dark:text-slate-100">
                {metrics.workCompletedCount} days
              </span>
            </div>
            <div className="flex justify-between items-center py-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-600 dark:text-slate-400">Leaves / Weekends (Excluded N/A)</span>
              <span className="font-bold text-slate-700 dark:text-slate-300">
                {metrics.workLeaveOrWeekendCount} days
              </span>
            </div>
            <div className="flex justify-between items-center py-1">
              <span className="text-slate-600 dark:text-slate-400">Discipline Goal Maintained</span>
              <span className="font-bold text-purple-600 dark:text-purple-400">
                {metrics.nofapMaintainedCount} recorded days
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
