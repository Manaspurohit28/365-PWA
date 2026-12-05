"use client";

import { useEffect, useState, useMemo } from "react";
import { SEED_VOCABULARY_WORDS, VocabularyWord } from "@/lib/vocab/seed-words";
import { repository } from "@/lib/db/repository";
import { VocabularyProgress } from "@/types";
import { isReviewDue } from "@/lib/vocab";
import {
  Search,
  Check,
  BookOpen,
  Clock,
  Brain,
  ThumbsUp,
  ThumbsDown,
} from "lucide-react";
import { clsx } from "clsx";

export function VocabularyView() {
  const [progressMap, setProgressMap] = useState<
    Record<string, VocabularyProgress>
  >({});
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>("All");
  const [statusFilter, setStatusFilter] = useState<
    "All" | "Due" | "Learned" | "Unlearned"
  >("All");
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

  const filteredWords = useMemo(() => {
    return SEED_VOCABULARY_WORDS.filter((w) => {
      const prog = progressMap[w.id];
      const learned = prog?.is_learned ?? false;
      const due = isReviewDue(prog);

      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matches =
          w.word.toLowerCase().includes(q) ||
          w.simple_definition.toLowerCase().includes(q) ||
          w.hindi_meaning.includes(q) ||
          w.synonyms.some((s) => s.toLowerCase().includes(q));
        if (!matches) return false;
      }

      if (selectedCategory !== "All" && w.category !== selectedCategory) {
        return false;
      }

      if (
        selectedDifficulty !== "All" &&
        w.difficulty_level !== selectedDifficulty
      ) {
        return false;
      }

      if (statusFilter === "Due" && !due) return false;
      if (statusFilter === "Learned" && !learned) return false;
      if (statusFilter === "Unlearned" && learned) return false;

      return true;
    });
  }, [
    searchTerm,
    selectedCategory,
    selectedDifficulty,
    statusFilter,
    progressMap,
  ]);

  const toggleLearned = async (wordId: string) => {
    const existing = progressMap[wordId];
    const nextStatus = !existing?.is_learned;
    const updated = await repository.toggleVocabularyLearned(
      wordId,
      nextStatus
    );
    setProgressMap((prev) => ({ ...prev, [wordId]: updated }));
  };

  const practiceWord = dueForReviewWords[practiceIndex];

  const handleReviewAction = async (remembered: boolean) => {
    if (!practiceWord) return;
    const updated = await repository.recordVocabularyReview(
      practiceWord.id,
      remembered
    );
    setProgressMap((prev) => ({ ...prev, [practiceWord.id]: updated }));
    setShowAnswer(false);
    if (practiceIndex < dueForReviewWords.length - 1) {
      setPracticeIndex((i) => i + 1);
    } else {
      setPracticeMode(false);
      setPracticeIndex(0);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header and Spaced Repetition Summary */}
      <section className="rounded-2xl border border-[#E6E4DD] bg-white p-5 sm:p-6 shadow-xs dark:border-[#2A2B30] dark:bg-[#18191C]">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-[#3B6E8C] dark:text-[#5B93B5]" />
              <h2 className="text-xl font-semibold tracking-tight text-[#1C1C1E] dark:text-[#F2F2F7]">
                Vocabulary Vault
              </h2>
            </div>
            <p className="text-xs text-[#6E6D68] dark:text-[#98989F] mt-1">
              365 curated words for CAT VARC, interviews &amp; leadership communication
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {dueForReviewWords.length > 0 && (
              <button
                onClick={() => {
                  setPracticeMode(true);
                  setPracticeIndex(0);
                  setShowAnswer(false);
                }}
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-[#B87324] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:opacity-90 active:scale-95 dark:bg-[#D9913B] dark:text-[#111214]"
              >
                <Brain className="h-4 w-4" /> Review Due ({dueForReviewWords.length})
              </button>
            )}

            <div className="rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3.5 py-2 text-xs dark:border-[#2A2B30] dark:bg-[#111214]">
              <span className="text-[#6E6D68] dark:text-[#98989F]">Learned: </span>
              <span className="font-semibold tabular-nums text-[#2E7D5B] dark:text-[#3E9C73]">
                {totalLearned} / 365
              </span>
            </div>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-[#F2F0EA] dark:border-[#222327] flex items-center gap-2 text-[11px] text-[#6E6D68] dark:text-[#98989F]">
          <Clock className="h-3.5 w-3.5 text-[#3B6E8C] dark:text-[#5B93B5] shrink-0" />
          <span>
            Spaced repetition intervals: 1d &rarr; 3d &rarr; 7d &rarr; 14d &rarr; 30d.
          </span>
        </div>
      </section>

      {/* Spaced Repetition Practice Flashcard */}
      {practiceMode && practiceWord && (
        <section className="rounded-2xl border-2 border-[#B87324]/60 bg-[#FDF4E7]/60 p-5 shadow-sm dark:border-[#D9913B]/50 dark:bg-[#291E11]/40 animate-in zoom-in-95 duration-200">
          <div className="flex items-center justify-between text-xs text-[#B87324] dark:text-[#D9913B] mb-3">
            <span className="font-semibold uppercase tracking-wider">
              Spaced Repetition Review ({practiceIndex + 1} of{" "}
              {dueForReviewWords.length})
            </span>
            <button
              onClick={() => setPracticeMode(false)}
              className="text-[#6E6D68] hover:text-[#1C1C1E] dark:text-[#98989F] dark:hover:text-[#F2F2F7]"
            >
              Exit Review
            </button>
          </div>

          <div className="rounded-xl bg-white p-6 text-center shadow-xs dark:bg-[#18191C] border border-[#E6E4DD] dark:border-[#2A2B30]">
            <h3 className="text-3xl font-bold text-[#1C1C1E] dark:text-[#F2F2F7]">
              {practiceWord.word}
            </h3>
            <p className="text-xs text-[#6E6D68] dark:text-[#98989F] font-mono mt-1">
              {practiceWord.pronunciation} &bull; {practiceWord.part_of_speech}
            </p>

            {showAnswer ? (
              <div className="mt-5 space-y-2.5 text-left border-t border-[#F2F0EA] dark:border-[#222327] pt-4 animate-in fade-in">
                <p className="text-sm font-medium text-[#1C1C1E] dark:text-[#F2F2F7]">
                  {practiceWord.simple_definition}
                </p>
                <p className="text-sm text-[#2E7D5B] dark:text-[#3E9C73] font-semibold">
                  हिन्दी: {practiceWord.hindi_meaning}
                </p>
                <p className="text-xs text-[#6E6D68] dark:text-[#98989F] italic">
                  &ldquo;{practiceWord.example_sentence}&rdquo;
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
                  <button
                    onClick={() => handleReviewAction(false)}
                    className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-[#F0D1D1] bg-[#FBEEEE] px-4 py-2 text-xs font-semibold text-[#B84444] hover:opacity-90 dark:border-[#422020] dark:bg-[#291414] dark:text-[#D96666]"
                  >
                    <ThumbsDown className="h-4 w-4" /> Forgot (Reset to 1d)
                  </button>
                  <button
                    onClick={() => handleReviewAction(true)}
                    className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-[#2E7D5B] px-4 py-2 text-xs font-semibold text-white hover:opacity-90 dark:bg-[#3E9C73] dark:text-[#111214]"
                  >
                    <ThumbsUp className="h-4 w-4" /> Remembered (Advance)
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setShowAnswer(true)}
                className="mt-5 min-h-[40px] rounded-xl bg-[#1C1C1E] px-5 py-2 text-xs font-semibold text-white hover:opacity-90 dark:bg-[#F2F2F7] dark:text-[#111214]"
              >
                Reveal Meaning &amp; Example
              </button>
            )}
          </div>
        </section>
      )}

      {/* Search & Filter Bar */}
      <div className="flex flex-col md:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8E8D87]" />
          <input
            type="text"
            placeholder="Search 365 words, definitions, Hindi meanings..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full min-h-[40px] rounded-xl border border-[#E6E4DD] bg-white pl-10 pr-3 py-2 text-xs text-[#1C1C1E] placeholder-[#8E8D87] focus:border-[#3B6E8C] focus:outline-none dark:border-[#2A2B30] dark:bg-[#18191C] dark:text-[#F2F2F7] shadow-xs"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(["All", "Due", "Learned", "Unlearned"] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={clsx(
                "min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-medium border transition",
                statusFilter === st
                  ? "bg-[#1C1C1E] text-white border-[#1C1C1E] dark:bg-[#F2F2F7] dark:text-[#111214] dark:border-[#F2F2F7]"
                  : "bg-white text-[#6E6D68] border-[#E6E4DD] hover:text-[#1C1C1E] dark:bg-[#18191C] dark:text-[#98989F] dark:border-[#2A2B30]"
              )}
            >
              {st}
            </button>
          ))}

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            aria-label="Filter vocabulary words by category"
            className="min-h-[38px] rounded-xl border border-[#E6E4DD] bg-white px-2.5 py-1.5 text-xs text-[#1C1C1E] focus:outline-none dark:border-[#2A2B30] dark:bg-[#18191C] dark:text-[#F2F2F7]"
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
            className="min-h-[38px] rounded-xl border border-[#E6E4DD] bg-white px-2.5 py-1.5 text-xs text-[#1C1C1E] focus:outline-none dark:border-[#2A2B30] dark:bg-[#18191C] dark:text-[#F2F2F7]"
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
          <div className="rounded-2xl border border-dashed border-[#D4D1C7] bg-white p-10 text-center dark:border-[#2A2B30] dark:bg-[#18191C]">
            <p className="text-sm font-medium text-[#6E6D68] dark:text-[#98989F]">
              No matching vocabulary words found.
            </p>
            <button
              onClick={() => {
                setSearchTerm("");
                setSelectedCategory("All");
                setSelectedDifficulty("All");
                setStatusFilter("All");
              }}
              className="mt-2.5 text-xs text-[#3B6E8C] hover:underline dark:text-[#5B93B5] font-semibold"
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
                  "rounded-2xl border bg-white p-4 transition-all shadow-xs dark:bg-[#18191C]",
                  due
                    ? "border-[#B87324]/60 dark:border-[#D9913B]/50"
                    : "border-[#E6E4DD] dark:border-[#2A2B30]"
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div
                    className="flex-1 cursor-pointer"
                    onClick={() => setSelectedWord(isExpanded ? null : word)}
                  >
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-mono font-medium text-[#8E8D87] tabular-nums">
                        #{word.day_number}
                      </span>
                      <h4 className="text-base font-semibold text-[#1C1C1E] dark:text-[#F2F2F7]">
                        {word.word}
                      </h4>
                      <span className="text-xs text-[#6E6D68] dark:text-[#98989F] font-mono">
                        {word.pronunciation}
                      </span>
                      <span className="rounded-md bg-[#F2F0EA] px-1.5 py-0.5 text-[10px] font-medium text-[#6E6D68] dark:bg-[#222327] dark:text-[#98989F]">
                        {word.part_of_speech}
                      </span>
                      {due && (
                        <span className="rounded-md bg-[#FDF4E7] px-1.5 py-0.5 text-[10px] font-semibold text-[#B87324] dark:bg-[#291E11] dark:text-[#D9913B]">
                          Review Due
                        </span>
                      )}
                    </div>

                    <p className="mt-1.5 text-xs text-[#1C1C1E] dark:text-[#E5E5EA]">
                      {word.simple_definition}
                    </p>
                    <p className="text-xs font-medium text-[#2E7D5B] dark:text-[#3E9C73] mt-0.5">
                      {word.hindi_meaning}
                    </p>
                  </div>

                  <button
                    onClick={() => toggleLearned(word.id)}
                    className={clsx(
                      "min-h-[36px] inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition shrink-0",
                      learned
                        ? "bg-[#EAF5EF] text-[#2E7D5B] border border-[#2E7D5B]/30 dark:bg-[#12291F] dark:text-[#3E9C73] dark:border-[#3E9C73]/30"
                        : "border border-[#E6E4DD] bg-[#FAF9F6] text-[#6E6D68] hover:text-[#1C1C1E] dark:border-[#2A2B30] dark:bg-[#111214] dark:text-[#98989F]"
                    )}
                  >
                    {learned ? <Check className="h-3.5 w-3.5" /> : null}
                    {learned ? "Learned" : "Mark"}
                  </button>
                </div>

                {isExpanded && (
                  <div className="mt-3 pt-3 border-t border-[#F2F0EA] dark:border-[#222327] text-xs space-y-2 animate-in fade-in">
                    <div>
                      <span className="font-semibold text-[#6E6D68] dark:text-[#98989F] block mb-0.5">
                        Example:
                      </span>
                      <p className="italic text-[#1C1C1E] dark:text-[#E5E5EA]">
                        &ldquo;{word.example_sentence}&rdquo;
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1">
                      <div>
                        <span className="text-[#6E6D68] dark:text-[#98989F] font-semibold mr-1">
                          Synonyms:
                        </span>
                        {word.synonyms.map((s) => (
                          <span
                            key={s}
                            className="inline-block rounded-md bg-[#F2F0EA] dark:bg-[#222327] px-1.5 py-0.5 text-[11px] text-[#1C1C1E] dark:text-[#E5E5EA] mr-1"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <div>
                        <span className="text-[#6E6D68] dark:text-[#98989F] font-semibold mr-1">
                          Antonyms:
                        </span>
                        {word.antonyms.map((a) => (
                          <span
                            key={a}
                            className="inline-block rounded-md bg-[#F2F0EA] dark:bg-[#222327] px-1.5 py-0.5 text-[11px] text-[#1C1C1E] dark:text-[#E5E5EA] mr-1"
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
