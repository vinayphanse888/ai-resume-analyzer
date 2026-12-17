import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  HelpCircle,
  Lightbulb,
  Loader2,
  MessagesSquare,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import {
  generateInterviewQuestions,
  type InterviewQuestion,
  type InterviewQuestionCategory,
  type ResumeAnalysisResult,
} from "~/lib/puter";

interface InterviewPrepProps {
  resumeText: string;
  jobTitle: string;
  companyName: string;
  jobDescription: string;
  missingKeywords: string[];
  analysisResult: ResumeAnalysisResult;
  onQuestionsChange?: (questions: InterviewQuestion[] | null) => void;
}

type CategoryFilter = "All" | InterviewQuestionCategory;

const FILTER_OPTIONS: CategoryFilter[] = [
  "All",
  "Technical",
  "Behavioral",
  "Gap / Role-Specific",
];

function getCategoryBadgeClasses(category: InterviewQuestionCategory): string {
  switch (category) {
    case "Technical":
      return "border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-900/60 dark:bg-indigo-950/60 dark:text-indigo-300";
    case "Behavioral":
      return "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900/60 dark:bg-sky-950/60 dark:text-sky-300";
    case "Gap / Role-Specific":
      return "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/60 dark:text-amber-300";
  }
}

function getDifficultyBadgeClasses(difficulty: "Medium" | "Hard"): string {
  if (difficulty === "Hard") {
    return "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/60 dark:text-rose-300";
  }
  return "border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300";
}

function formatError(err: unknown): string {
  if (err instanceof Error && err.message) {
    return err.message;
  }
  if (err && typeof err === "object") {
    const record = err as { message?: unknown; error?: unknown };
    if (typeof record.message === "string" && record.message.trim()) {
      return record.message;
    }
    if (typeof record.error === "string" && record.error.trim()) {
      return record.error;
    }
  }
  return "Failed to generate interview questions. Please try again.";
}

export function InterviewPrep({
  resumeText,
  jobTitle,
  companyName,
  jobDescription,
  missingKeywords,
  analysisResult,
  onQuestionsChange,
}: InterviewPrepProps) {
  const [questions, setQuestions] = useState<InterviewQuestion[] | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<CategoryFilter>("All");
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setQuestions(null);
    setError(null);
    setActiveFilter("All");
    setExpandedIds({});
    onQuestionsChange?.(null);
  }, [analysisResult, resumeText, jobDescription, onQuestionsChange]);

  const handleGenerate = useCallback(async () => {
    if (!resumeText.trim() || !jobDescription.trim() || isGenerating) {
      return;
    }

    setIsGenerating(true);
    setError(null);

    try {
      const generated = await generateInterviewQuestions({
        resumeText,
        jobTitle,
        companyName,
        jobDescription,
        missingKeywords,
      });
      setQuestions(generated);
      setActiveFilter("All");
      setExpandedIds({});
      onQuestionsChange?.(generated);
    } catch (err) {
      setError(formatError(err));
    } finally {
      setIsGenerating(false);
    }
  }, [
    resumeText,
    jobTitle,
    companyName,
    jobDescription,
    missingKeywords,
    isGenerating,
  ]);

  const toggleStrategy = (id: string) => {
    setExpandedIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const filteredQuestions =
    questions?.filter(
      (q) => activeFilter === "All" || q.category === activeFilter,
    ) ?? [];

  return (
    <div
      className={`rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900/60 ${
        !questions ? "print:hidden" : ""
      }`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
            <MessagesSquare className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              AI Mock Interview Prep
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 print:hidden">
              Practice 6 targeted technical, behavioral, and gap-probing
              questions tailored to your resume and this role.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void handleGenerate()}
          disabled={isGenerating}
          className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-60 print:hidden"
        >
          {isGenerating ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Generating...</span>
            </>
          ) : questions ? (
            <>
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Regenerate Questions</span>
            </>
          ) : (
            <>
              <Sparkles className="h-3.5 w-3.5" />
              <span>Generate Interview Questions</span>
            </>
          )}
        </button>
      </div>

      {isGenerating && (
        <div className="mt-5 space-y-3 animate-pulse">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/40"
            >
              <div className="flex gap-2">
                <div className="h-5 w-20 rounded-full bg-slate-200 dark:bg-slate-800" />
                <div className="h-5 w-16 rounded-full bg-slate-200 dark:bg-slate-800" />
              </div>
              <div className="mt-3 h-4 w-full rounded bg-slate-200 dark:bg-slate-800" />
              <div className="mt-2 h-4 w-2/3 rounded bg-slate-200 dark:bg-slate-800" />
            </div>
          ))}
        </div>
      )}

      {error && !isGenerating && (
        <div
          role="alert"
          className="mt-5 flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700 sm:flex-row sm:items-center sm:justify-between dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
        >
          <span className="flex items-start gap-2 font-medium">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </span>
          <button
            type="button"
            onClick={() => void handleGenerate()}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 self-start rounded-lg bg-rose-600 px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-rose-500 sm:self-auto"
          >
            <RefreshCw className="h-3 w-3" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {questions && !isGenerating && (
        <div className="mt-5 space-y-4">
          {/* Category Filter Pills */}
          <div
            className="flex flex-wrap items-center gap-2 print:hidden"
            role="tablist"
            aria-label="Filter interview questions by category"
          >
            {FILTER_OPTIONS.map((filterOption) => {
              const count =
                filterOption === "All"
                  ? questions.length
                  : questions.filter((q) => q.category === filterOption).length;
              const isSelected = activeFilter === filterOption;

              return (
                <button
                  key={filterOption}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveFilter(filterOption)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                    isSelected
                      ? "border-indigo-600 bg-indigo-600 text-white shadow-2xs"
                      : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                  }`}
                >
                  <span>{filterOption}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[10px] font-semibold ${
                      isSelected
                        ? "bg-white/20 text-white"
                        : "bg-slate-200/80 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Question Cards */}
          {filteredQuestions.length === 0 ? (
            <p className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400">
              No questions matched the {activeFilter} category.
            </p>
          ) : (
            <div className="space-y-3">
              {filteredQuestions.map((item) => {
                const isExpanded = Boolean(expandedIds[item.id]);

                return (
                  <div
                    key={item.id}
                    className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-950/40"
                  >
                    <div className="p-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getCategoryBadgeClasses(item.category)}`}
                        >
                          {item.category}
                        </span>
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${getDifficultyBadgeClasses(item.difficulty)}`}
                        >
                          {item.difficulty}
                        </span>
                      </div>

                      <p className="mt-3 text-sm font-medium leading-relaxed text-slate-900 dark:text-white">
                        {item.question}
                      </p>

                      <div className="mt-3 print:hidden">
                        <button
                          type="button"
                          onClick={() => toggleStrategy(item.id)}
                          aria-expanded={isExpanded}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                        >
                          <Lightbulb className="h-3.5 w-3.5 text-indigo-500" />
                          <span>
                            {isExpanded
                              ? "Hide Answer Strategy"
                              : "Show Answer Strategy"}
                          </span>
                          <ChevronDown
                            className={`h-3.5 w-3.5 text-slate-400 transition-transform duration-200 ${
                              isExpanded ? "rotate-180" : ""
                            }`}
                          />
                        </button>
                      </div>
                    </div>

                    <div
                      className={
                        isExpanded
                          ? "space-y-3 border-t border-slate-200/80 bg-white p-4 dark:border-slate-800/80 dark:bg-slate-900/60"
                          : "hidden space-y-3 border-t border-slate-200/80 bg-white p-4 print:block dark:border-slate-800/80 dark:bg-slate-900/60"
                      }
                    >
                      {item.whyTheyAsk && (
                        <div className="rounded-lg border border-slate-200/80 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-950/50">
                          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                            <HelpCircle className="h-3.5 w-3.5 text-indigo-500" />
                            Why They Ask This
                          </p>
                          <p className="mt-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                            {item.whyTheyAsk}
                          </p>
                        </div>
                      )}

                      {item.talkingPoints.length > 0 && (
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                            Answer Strategy &amp; Talking Points
                          </p>
                          <ul className="mt-2 space-y-2">
                            {item.talkingPoints.map((point, ptIndex) => (
                              <li
                                key={`${item.id}-pt-${ptIndex}`}
                                className="flex items-start gap-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300"
                              >
                                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                                <span>{point}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
