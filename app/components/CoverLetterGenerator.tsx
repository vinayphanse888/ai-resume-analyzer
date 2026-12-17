import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  FileSignature,
  Loader2,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import {
  generateCoverLetter,
  type CoverLetterTone,
  type ResumeAnalysisResult,
} from "~/lib/puter";

interface CoverLetterGeneratorProps {
  resumeText: string;
  jobTitle: string;
  companyName: string;
  jobDescription: string;
  analysisResult: ResumeAnalysisResult;
  onCoverLetterChange?: (letter: string | null) => void;
}

const TONE_OPTIONS: Array<{ value: CoverLetterTone; label: string }> = [
  { value: "professional", label: "Professional" },
  { value: "enthusiastic", label: "Enthusiastic" },
  { value: "concise", label: "Concise" },
];

function buildDownloadFilename(companyName: string): string {
  const sanitized = companyName
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return `Cover_Letter_${sanitized || "Application"}.txt`;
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
  return "Failed to generate cover letter. Please try again.";
}

export function CoverLetterGenerator({
  resumeText,
  jobTitle,
  companyName,
  jobDescription,
  analysisResult,
  onCoverLetterChange,
}: CoverLetterGeneratorProps) {
  const [tone, setTone] = useState<CoverLetterTone>("professional");
  const [coverLetter, setCoverLetter] = useState<string>("");
  const [hasGenerated, setHasGenerated] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isCopied, setIsCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setCoverLetter("");
    setHasGenerated(false);
    setError(null);
    setIsCopied(false);
    onCoverLetterChange?.(null);
  }, [analysisResult, resumeText, jobDescription, onCoverLetterChange]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleGenerate = useCallback(async () => {
    if (!resumeText.trim() || !jobDescription.trim() || isGenerating) {
      return;
    }

    setIsGenerating(true);
    setError(null);
    setIsCopied(false);

    try {
      const drafted = await generateCoverLetter({
        resumeText,
        jobTitle,
        companyName,
        jobDescription,
        tone,
      });
      setCoverLetter(drafted);
      setHasGenerated(true);
      onCoverLetterChange?.(drafted);
    } catch (err) {
      setError(formatError(err));
    } finally {
      setIsGenerating(false);
    }
  }, [resumeText, jobTitle, companyName, jobDescription, tone, isGenerating]);

  const handleCopy = async () => {
    if (!coverLetter.trim()) return;
    try {
      await navigator.clipboard.writeText(coverLetter);
      setIsCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setIsCopied(false);
      }, 2000);
    } catch {
      // Clipboard write unavailable or denied
    }
  };

  const handleDownload = () => {
    if (!coverLetter.trim()) return;
    const blob = new Blob([coverLetter], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = buildDownloadFilename(companyName);
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className={`rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900/60 ${
        !hasGenerated ? "print:hidden" : "print-avoid-break"
      }`}
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
              <FileSignature className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Tailored Cover Letter
              </h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 print:hidden">
                Draft a role-specific cover letter grounded in your actual
                projects and skills, ready to edit, copy, or download.
              </p>
            </div>
          </div>

          {!hasGenerated && (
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
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Generate Cover Letter</span>
                </>
              )}
            </button>
          )}
        </div>

        {/* Tone Selector */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800/80 dark:bg-slate-950/40 print:hidden">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
            Tone
          </span>
          <div
            className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-800 dark:bg-slate-900"
            role="radiogroup"
            aria-label="Cover letter tone"
          >
            {TONE_OPTIONS.map((option) => {
              const active = tone === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setTone(option.value)}
                  disabled={isGenerating}
                  className={`cursor-pointer rounded-md px-3 py-1 text-xs font-medium transition disabled:cursor-not-allowed ${
                    active
                      ? "bg-indigo-600 text-white shadow-2xs"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {isGenerating && (
        <div className="mt-5 space-y-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 animate-pulse dark:border-slate-800 dark:bg-slate-950/40">
          <div className="h-3.5 w-40 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-3.5 w-full rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-3.5 w-11/12 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-3.5 w-full rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-3.5 w-4/5 rounded bg-slate-200 dark:bg-slate-800" />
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

      {hasGenerated && !isGenerating && (
        <div className="mt-5 space-y-3">
          <textarea
            value={coverLetter}
            onChange={(event) => {
              const nextValue = event.target.value;
              setCoverLetter(nextValue);
              onCoverLetterChange?.(nextValue);
            }}
            rows={12}
            aria-label="Editable tailored cover letter"
            className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs leading-relaxed text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-200 dark:focus:border-indigo-400 dark:focus:bg-slate-950 print:hidden"
          />

          <div className="hidden whitespace-pre-wrap rounded-xl border border-slate-200 bg-white p-4 text-xs leading-relaxed text-slate-800 print:block">
            {coverLetter}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
            <button
              type="button"
              onClick={() => void handleGenerate()}
              disabled={isGenerating}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Regenerate</span>
            </button>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopy()}
                disabled={!coverLetter.trim()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {isCopied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-emerald-700 dark:text-emerald-400">
                      Copied!
                    </span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy Cover Letter</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDownload}
                disabled={!coverLetter.trim()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download .txt</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
