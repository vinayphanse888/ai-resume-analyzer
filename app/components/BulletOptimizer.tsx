import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Check,
  Copy,
  Loader2,
  RefreshCw,
  Sparkles,
  Tag,
  Wand2,
} from "lucide-react";
import {
  optimizeResumeBullets,
  type ResumeAnalysisResult,
  type RewrittenBullet,
} from "~/lib/puter";

interface BulletOptimizerProps {
  resumeText: string;
  jobTitle: string;
  companyName: string;
  jobDescription: string;
  missingKeywords: string[];
  analysisResult: ResumeAnalysisResult;
  onBulletsChange?: (bullets: RewrittenBullet[] | null) => void;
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
  return "Failed to generate improved bullet points. Please try again.";
}

export function BulletOptimizer({
  resumeText,
  jobTitle,
  companyName,
  jobDescription,
  missingKeywords,
  analysisResult,
  onBulletsChange,
}: BulletOptimizerProps) {
  const [bullets, setBullets] = useState<RewrittenBullet[] | null>(null);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  // Reset generated rewrites when switching to a different resume or analysis
  useEffect(() => {
    setBullets(null);
    setError(null);
    setCopiedIndex(null);
    onBulletsChange?.(null);
  }, [analysisResult, resumeText, jobDescription, onBulletsChange]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleGenerate = useCallback(async () => {
    if (!resumeText.trim() || !jobDescription.trim() || isOptimizing) {
      return;
    }

    setIsOptimizing(true);
    setError(null);
    setCopiedIndex(null);

    try {
      const rewrites = await optimizeResumeBullets({
        resumeText,
        jobTitle,
        companyName,
        jobDescription,
        missingKeywords,
      });
      setBullets(rewrites);
      onBulletsChange?.(rewrites);
    } catch (err) {
      setError(formatError(err));
    } finally {
      setIsOptimizing(false);
    }
  }, [
    resumeText,
    jobTitle,
    companyName,
    jobDescription,
    missingKeywords,
    isOptimizing,
  ]);

  const handleCopy = async (text: string, index: number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(index);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedIndex((prev) => (prev === index ? null : prev));
      }, 2000);
    } catch {
      // Clipboard write unavailable or denied
    }
  };

  return (
    <div
      className={`rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900/60 ${
        !bullets ? "print:hidden" : "print-avoid-break"
      }`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
            <Wand2 className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Optimize Bullet Points (Fix My Resume)
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 print:hidden">
              Rewrite weak resume bullets with stronger action verbs, truthful
              impact framing, and relevant missing keywords.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void handleGenerate()}
          disabled={isOptimizing}
          className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-60 print:hidden"
        >
          {isOptimizing ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Generating...</span>
            </>
          ) : bullets ? (
            <>
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Regenerate Bullets</span>
            </>
          ) : (
            <>
              <Sparkles className="h-3.5 w-3.5" />
              <span>Generate Improved Bullets</span>
            </>
          )}
        </button>
      </div>

      {isOptimizing && (
        <div className="mt-5 space-y-3 animate-pulse">
          {[1, 2].map((item) => (
            <div
              key={item}
              className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/40"
            >
              <div className="h-3 w-24 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="mt-2.5 h-4 w-full rounded bg-slate-200 dark:bg-slate-800" />
              <div className="mt-4 h-3 w-28 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="mt-2 h-4 w-5/6 rounded bg-slate-200 dark:bg-slate-800" />
            </div>
          ))}
        </div>
      )}

      {error && !isOptimizing && (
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

      {bullets && !isOptimizing && (
        <div className="mt-5 space-y-4">
          {bullets.map((bullet, index) => {
            const isCopied = copiedIndex === index;
            return (
              <div
                key={`${index}-${bullet.original.slice(0, 24)}`}
                className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-950/40"
              >
                <div className="space-y-3">
                  {/* Original */}
                  <div className="rounded-lg border border-slate-200/80 bg-white p-3 dark:border-slate-800 dark:bg-slate-900/70">
                    <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                      Original
                    </span>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {bullet.original}
                    </p>
                  </div>

                  {/* AI-Improved */}
                  <div className="rounded-lg border border-emerald-200/80 bg-emerald-50/60 p-3 dark:border-emerald-900/50 dark:bg-emerald-950/25">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                        <ArrowRight className="h-3 w-3" />
                        AI-Improved
                      </span>

                      <button
                        type="button"
                        onClick={() => void handleCopy(bullet.improved, index)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 transition hover:bg-emerald-50 dark:border-emerald-900/60 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 print:hidden"
                      >
                        {isCopied ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                            <span className="text-emerald-700 dark:text-emerald-400">
                              Copied!
                            </span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>

                    <p className="mt-2 text-xs leading-relaxed font-medium text-slate-900 dark:text-white">
                      {bullet.improved}
                    </p>
                  </div>

                  {/* Keywords Added & Reason */}
                  <div className="flex flex-col gap-2 pt-0.5">
                    {bullet.keywordsAdded.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          <Tag className="h-3 w-3 text-indigo-500" />
                          Keywords added:
                        </span>
                        {bullet.keywordsAdded.map((kw) => (
                          <span
                            key={kw}
                            className="inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-medium text-indigo-700 dark:border-indigo-900/60 dark:bg-indigo-950/60 dark:text-indigo-300"
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                    )}

                    {bullet.reason && (
                      <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          Why it scores higher:
                        </span>{" "}
                        {bullet.reason}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
