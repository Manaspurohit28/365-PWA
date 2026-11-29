"use client";

import { useEffect, useState, useMemo } from "react";
import { SEED_VOCABULARY_WORDS, VocabularyWord } from "@/lib/vocab/seed-words";
import { repository } from "@/lib/db/repository";
import { VocabularyProgress } from "@/types";
import { isReviewDue } from "@/lib/vocab";
import { 
  Search, 
  Filter, 
  Check, 
  RotateCcw, 
  BookOpen, 
  Sparkles, 
  Clock, 
  ChevronRight,
  Brain,
  ThumbsUp,
  ThumbsDown
} from "lucide-react";
import { clsx } from "clsx";

export function VocabularyView() {
  const [progressMap, setProgressMap] = useState<Record<string, VocabularyProgress>>({});
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>("All");
  const [statusFilter, setStatusFilter] = useState<"All" | "Due" | "Learned" | "Unlearned">("All");
  const [selectedWord, setSelectedWord] = useState<VocabularyWord | null>(null);
  const [practiceMode, setPracticeMode] = useState<boolean>(false);
  const [practiceIndex, setPracticeIndex] = useState<number>(0);
  const [showAnswer, setShowAnswer] = useState<boolean>(false);

  useEffect(() => {
    let mounted = true;
    repository.getAllVocabularyProgress().then((list) => {
      if (!mounted) return;
      const map: Record<string, VocabularyProgress> = {};
      list.forEach((p) => {
        map[p.word_id] = p;
      });
      setProgressMap(map);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const totalLearned = useMemo(() => {
    return Object.values(progressMap).filter((p) => p.is_learned).length;
  }, [progressMap]);

  const dueForReviewWords = useMemo(() => {
    return SEED_VOCABULARY_WORDS.filter((w) => {
      const p = progressMap[w.id];
      return isReviewDue(p);
    });
  }, [progressMap]);

  // Filtered words
  const filteredWords = useMemo(() => {
    return SEED_VOCABULARY_WORDS.filter((w) => {
      const prog = progressMap[w.id];
      const learned = prog?.is_learned ?? false;
      const due = isReviewDue(prog);

      // Search matching
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matches =
          w.word.toLowerCase().includes(q) ||
          w.simple_definition.toLowerCase().includes(q) ||
          w.hindi_meaning.includes(q) ||
          w.synonyms.some((s) => s.toLowerCase().includes(q));
        if (!matches) return false;
      }

      // Category matching
      if (selectedCategory !== "All" && w.category !== selectedCategory) {
        return false;
      }

      // Difficulty matching
      if (selectedDifficulty !== "All" && w.difficulty_level !== selectedDifficulty) {
        return false;
      }

      // Status matching
      if (statusFilter === "Due" && !due) return false;
      if (statusFilter === "Learned" && !learned) return false;
      if (statusFilter === "Unlearned" && learned) return false;

      return true;
    });
  }, [searchTerm, selectedCategory, selectedDifficulty, statusFilter, progressMap]);

  const toggleLearned = async (wordId: string) => {
    const existing = progressMap[wordId];
    const nextStatus = !existing?.is_learned;
    const updated = await repository.toggleVocabularyLearned(wordId, nextStatus);
    setProgressMap((prev) => ({ ...prev, [wordId]: updated }));
  };

  const handleReviewAction = async (remembered: boolean) => {
    if (!practiceWord) return;
    const updated = await repository.recordVocabularyReview(practiceWord.id, remembered);
    setProgressMap((prev) => ({ ...prev, [practiceWord.id]: updated }));
    setShowAnswer(false);
    if (practiceIndex < dueForReviewWords.length - 1) {
      setPracticeIndex((i) => i + 1);
    } else {
      setPracticeMode(false);
      setPracticeIndex(0);
    }
  };

  const practiceWord = dueForReviewWords[practiceIndex];

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header and Spaced Repetition Summary */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/90">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                Vocabulary Vault
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              365 Curated Words for CAT VARC, Interviews & Leadership Communication
            </p>
          </div>

          <div className="flex items-center gap-2">
            {dueForReviewWords.length > 0 && (
              <button
                onClick={() => {
                  setPracticeMode(true);
                  setPracticeIndex(0);
                  setShowAnswer(false);
                }}
                className="flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 shadow-sm transition hover:bg-amber-400 active:scale-95"
              >
                <Brain className="h-4 w-4" /> Review Due ({dueForReviewWords.length})
              </button>
            )}

            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs dark:border-slate-800 dark:bg-slate-800/60">
              <span className="text-slate-500 dark:text-slate-400">Learned: </span>
              <span className="font-bold text-slate-900 dark:text-emerald-400">
                {totalLearned} / 365
              </span>
            </div>
          </div>
        </div>

        {/* Spaced Repetition Explainer */}
        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <Clock className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
          <span>
            Spaced repetition intervals: 1d → 3d → 7d → 14d → 30d. Master words with high cognitive retention.
          </span>
        </div>
      </div>

      {/* Spaced Repetition Practice Flashcard Modal / Banner */}
      {practiceMode && practiceWord && (
        <div className="rounded-2xl border-2 border-amber-400 bg-amber-50/50 p-5 shadow-lg dark:border-amber-500/50 dark:bg-amber-950/20 animate-in zoom-in-95 duration-200">
          <div className="flex items-center justify-between text-xs text-amber-800 dark:text-amber-300 mb-3">
            <span className="font-semibold uppercase tracking-wider">
              Spaced Repetition Review ({practiceIndex + 1} of {dueForReviewWords.length})
            </span>
            <button
              onClick={() => setPracticeMode(false)}
              className="text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            >
              Exit Review
            </button>
          </div>

          <div className="rounded-xl bg-white p-5 text-center shadow-sm dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <h3 className="text-3xl font-extrabold text-slate-900 dark:text-white">
              {practiceWord.word}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-1">
              {practiceWord.pronunciation} • {practiceWord.part_of_speech}
            </p>

            {showAnswer ? (
              <div className="mt-4 space-y-2 text-left border-t border-slate-100 dark:border-slate-800 pt-3 animate-in fade-in">
                <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                  {practiceWord.simple_definition}
                </p>
                <p className="text-sm text-emerald-600 dark:text-emerald-400 font-semibold">
                  हिन्दी: {practiceWord.hindi_meaning}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400 italic">
                  &ldquo;{practiceWord.example_sentence}&rdquo;
                </p>
                <div className="flex items-center justify-center gap-3 pt-3">
                  <button
                    onClick={() => handleReviewAction(false)}
                    className="flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
                  >
                    <ThumbsDown className="h-4 w-4" /> Forgot (Reset to 1d)
                  </button>
                  <button
                    onClick={() => handleReviewAction(true)}
                    className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 dark:bg-emerald-500 dark:text-slate-950"
                  >
                    <ThumbsUp className="h-4 w-4" /> Remembered (Advance)
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setShowAnswer(true)}
                className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900"
              >
                Reveal Meaning & Example
              </button>
            )}
          </div>
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="flex flex-col md:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search 365 words, definitions, Hindi meanings..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-slate-400 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 shadow-sm"
          />
        </div>

        {/* Filter Badges */}
        <div className="flex flex-wrap gap-1.5">
          {["All", "Due", "Learned", "Unlearned"].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st as any)}
              className={clsx(
                "px-3 py-1.5 rounded-xl text-xs font-medium border transition",
                statusFilter === st
                  ? "bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-400 dark:border-slate-800"
              )}
            >
              {st}
            </button>
          ))}

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            aria-label="Filter vocabulary words by category"
            className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
          >
            <option value="All">All Categories</option>
            <option value="CAT VARC">CAT VARC</option>
            <option value="Interviews">Interviews</option>
            <option value="Professional">Professional</option>
            <option value="Academic">Academic</option>
          </select>

          <select
            value={selectedDifficulty}
            onChange={(e) => setSelectedDifficulty(e.target.value)}
            aria-label="Filter vocabulary words by difficulty"
            className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
          >
            <option value="All">All Levels</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="advanced">Advanced</option>
          </select>
        </div>
      </div>

      {/* Vocabulary List */}
      <div className="space-y-3">
        {filteredWords.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
            <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
              No matching vocabulary words found.
            </p>
            <button
              onClick={() => {
                setSearchTerm("");
                setSelectedCategory("All");
                setSelectedDifficulty("All");
                setStatusFilter("All");
              }}
              className="mt-2 text-xs text-emerald-600 hover:underline dark:text-emerald-400 font-semibold"
            >
              Reset all filters
            </button>
          </div>
        ) : (
          filteredWords.map((word) => {
            const prog = progressMap[word.id];
            const learned = prog?.is_learned ?? false;
            const due = isReviewDue(prog);
            const isExpanded = selectedWord?.id === word.id;

            return (
              <div
                key={word.id}
                className={clsx(
                  "rounded-xl border bg-white p-4 transition-all shadow-sm dark:bg-slate-900",
                  learned
                    ? "border-slate-200 dark:border-slate-800"
                    : "border-slate-200/70 dark:border-slate-800/70",
                  due && "ring-1 ring-amber-400/80"
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div
                    className="flex-1 cursor-pointer"
                    onClick={() => setSelectedWord(isExpanded ? null : word)}
                  >
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-mono font-medium text-slate-400">
                        #{word.day_number}
                      </span>
                      <h4 className="text-base font-bold text-slate-900 dark:text-slate-100">
                        {word.word}
                      </h4>
                      <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                        {word.pronunciation}
                      </span>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                        {word.part_of_speech}
                      </span>
                      {due && (
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                          Review Due
                        </span>
                      )}
                    </div>

                    <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">
                      {word.simple_definition}
                    </p>
                    <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400 mt-0.5">
                      {word.hindi_meaning}
                    </p>
                  </div>

                  <button
                    onClick={() => toggleLearned(word.id)}
                    className={clsx(
                      "flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition shrink-0",
                      learned
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800"
                        : "border border-slate-200 text-slate-500 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800"
                    )}
                  >
                    {learned ? <Check className="h-3.5 w-3.5" /> : null}
                    {learned ? "Learned" : "Mark"}
                  </button>
                </div>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs space-y-2 animate-in fade-in">
                    <div>
                      <span className="font-semibold text-slate-500 dark:text-slate-400 block mb-0.5">
                        Example:
                      </span>
                      <p className="italic text-slate-800 dark:text-slate-200">
                        &ldquo;{word.example_sentence}&rdquo;
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1">
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 font-semibold mr-1">
                          Synonyms:
                        </span>
                        {word.synonyms.map((s) => (
                          <span
                            key={s}
                            className="inline-block rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[11px] text-slate-700 dark:text-slate-300 mr-1"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 font-semibold mr-1">
                          Antonyms:
                        </span>
                        {word.antonyms.map((a) => (
                          <span
                            key={a}
                            className="inline-block rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[11px] text-slate-700 dark:text-slate-300 mr-1"
                          >
                            {a}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
