import { useCallback, useEffect, useState } from "react";
import type { Route } from "./+types/history";
import {
  AlertCircle,
  Award,
  Briefcase,
  Building2,
  Calendar,
  Eye,
  FileText,
  History as HistoryIcon,
  Loader2,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { Link } from "react-router";
import { AnalysisResults } from "~/components/AnalysisResults";
import { AuthGuard } from "~/components/AuthGuard";
import { Navbar } from "~/components/Navbar";
import { usePuterAuth } from "~/context/PuterAuthContext";
import {
  deleteAnalysisRecord,
  getAllAnalysisRecords,
  readPuterFileBlob,
  type SavedResumeAnalysis,
} from "~/lib/puter";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Analysis History | AI Resume Analyzer" },
    {
      name: "description",
      content:
        "Review past resume analyses, ATS scores, and saved application reports.",
    },
  ];
}

function getScoreBadgeClasses(score: number): string {
  if (score >= 75) {
    return "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/60 dark:text-emerald-300";
  }
  if (score >= 50) {
    return "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/60 dark:text-amber-300";
  }
  return "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/60 dark:text-rose-300";
}

function formatDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "Unknown date";
  }
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function ResumePreviewThumbnail({
  previewPath,
  fileName,
}: {
  previewPath: string;
  fileName: string;
}) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(Boolean(previewPath));
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    if (!previewPath) {
      setObjectUrl(null);
      setIsLoading(false);
      return;
    }

    let active = true;
    let createdUrl: string | null = null;
    setIsLoading(true);
    setHasError(false);

    void readPuterFileBlob(previewPath)
      .then((blob) => {
        if (!active) return;
        createdUrl = URL.createObjectURL(blob);
        setObjectUrl(createdUrl);
      })
      .catch(() => {
        if (!active) return;
        setHasError(true);
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [previewPath]);

  if (isLoading) {
    return (
      <div className="flex h-44 w-full items-center justify-center bg-slate-100 dark:bg-slate-950/70">
        <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
      </div>
    );
  }

  if (!objectUrl || hasError) {
    return (
      <div className="flex h-44 w-full flex-col items-center justify-center gap-2 bg-slate-100/80 px-4 text-center dark:bg-slate-950/70">
        <FileText className="h-8 w-8 text-slate-400 dark:text-slate-500" />
        <span className="max-w-full truncate text-xs text-slate-500 dark:text-slate-400">
          {fileName}
        </span>
      </div>
    );
  }

  return (
    <div className="h-44 w-full overflow-hidden bg-white dark:bg-slate-950">
      <img
        src={objectUrl}
        alt={`Preview of ${fileName}`}
        className="h-full w-full object-contain object-top"
      />
    </div>
  );
}

function HistoryCardsSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {[1, 2, 3].map((item) => (
        <div
          key={item}
          className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs animate-pulse dark:border-slate-800 dark:bg-slate-900/60"
        >
          <div className="h-44 bg-slate-200/70 dark:bg-slate-800/70" />
          <div className="space-y-3 p-5">
            <div className="h-4 w-2/3 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-3 w-1/2 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="flex gap-2 pt-2">
              <div className="h-6 w-20 rounded-full bg-slate-200 dark:bg-slate-800" />
              <div className="h-6 w-24 rounded-full bg-slate-200 dark:bg-slate-800" />
            </div>
            <div className="h-9 w-full rounded-xl bg-slate-200 dark:bg-slate-800" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function HistoryPage() {
  const { isAuthenticated } = usePuterAuth();

  const [records, setRecords] = useState<SavedResumeAnalysis[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedRecord, setSelectedRecord] =
    useState<SavedResumeAnalysis | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const loadRecords = useCallback(async () => {
    if (!isAuthenticated) {
      setRecords([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setLoadError(null);

    try {
      const data = await getAllAnalysisRecords();
      setRecords(data);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : "Failed to load saved resume analyses.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  useEffect(() => {
    if (!selectedRecord) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedRecord(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedRecord]);

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    setDeleteError(null);

    try {
      await deleteAnalysisRecord(id);
      setRecords((prev) => prev.filter((item) => item.id !== id));
      setConfirmDeleteId(null);
      if (selectedRecord?.id === id) {
        setSelectedRecord(null);
      }
    } catch (err) {
      setDeleteError(
        err instanceof Error
          ? err.message
          : "Failed to delete analysis record.",
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main
        className={`mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8 ${
          selectedRecord ? "print:hidden" : ""
        }`}
      >
        <AuthGuard>
          <section className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                Application &amp; Resume History
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
                Review previously analyzed resumes, compare ATS scores across
                target roles, and reopen full AI reports anytime.
              </p>
            </div>

            <Link
              to="/"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-500"
            >
              <Plus className="h-4 w-4" />
              <span>New Analysis</span>
            </Link>
          </section>

          {deleteError && (
            <div
              role="alert"
              className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
            >
              <span className="flex items-center gap-2 font-medium">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {deleteError}
              </span>
              <button
                type="button"
                onClick={() => setDeleteError(null)}
                className="cursor-pointer font-semibold underline underline-offset-2"
              >
                Dismiss
              </button>
            </div>
          )}

          {isLoading ? (
            <HistoryCardsSkeleton />
          ) : loadError ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-white px-6 py-16 text-center shadow-xs dark:border-rose-900/60 dark:bg-slate-900/60">
              <AlertCircle className="h-10 w-10 text-rose-500" />
              <h2 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
                Unable to Load History
              </h2>
              <p className="mt-1.5 max-w-md text-sm text-rose-600 dark:text-rose-300">
                {loadError}
              </p>
              <button
                type="button"
                onClick={() => void loadRecords()}
                className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Try Again</span>
              </button>
            </div>
          ) : records.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900/60">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                <HistoryIcon className="h-6 w-6" />
              </div>
              <h2 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
                No Saved Analyses Yet
              </h2>
              <p className="mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">
                Analyze a resume against a target job description and it will
                automatically be saved here for easy review.
              </p>
              <Link
                to="/"
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-500"
              >
                <Plus className="h-4 w-4" />
                <span>Analyze Your First Resume</span>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {records.map((record) => {
                const isConfirming = confirmDeleteId === record.id;
                const isDeleting = deletingId === record.id;
                const overallBadge = getScoreBadgeClasses(
                  record.analysis.overallScore,
                );
                const atsBadge = getScoreBadgeClasses(record.analysis.ATS.score);

                return (
                  <article
                    key={record.id}
                    className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/60 dark:hover:border-slate-700"
                  >
                    <div className="relative border-b border-slate-200/80 dark:border-slate-800/80">
                      <ResumePreviewThumbnail
                        previewPath={record.previewPath}
                        fileName={record.fileName}
                      />
                      <span
                        className={`absolute top-3 right-3 inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-bold shadow-xs backdrop-blur-xs ${overallBadge}`}
                      >
                        <Award className="h-3.5 w-3.5" />
                        {record.analysis.overallScore}/100
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col p-5">
                      <div className="min-w-0">
                        <h2 className="truncate text-base font-semibold text-slate-900 dark:text-white">
                          {record.jobTitle || "Target Role"}
                        </h2>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                          <span className="inline-flex items-center gap-1 truncate">
                            <Building2 className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">
                              {record.companyName || "Company not specified"}
                            </span>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5 shrink-0" />
                            {formatDate(record.createdAt)}
                          </span>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${atsBadge}`}
                        >
                          <ShieldCheck className="h-3 w-3" />
                          ATS: {record.analysis.ATS.score}/100
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                          <FileText className="h-3 w-3" />
                          <span className="max-w-[130px] truncate">
                            {record.fileName}
                          </span>
                        </span>
                      </div>

                      <div className="mt-5 border-t border-slate-200/80 pt-4 dark:border-slate-800/80">
                        {isConfirming ? (
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium text-rose-600 dark:text-rose-400">
                              Delete this report?
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                disabled={isDeleting}
                                className="cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDelete(record.id)}
                                disabled={isDeleting}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                {isDeleting && (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                )}
                                <span>
                                  {isDeleting ? "Deleting..." : "Confirm"}
                                </span>
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedRecord(record)}
                              className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-500"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              <span>View Full Report</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(record.id)}
                              aria-label={`Delete report for ${record.jobTitle || record.fileName}`}
                              className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:border-rose-900/60 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Delete</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </AuthGuard>
      </main>

      {selectedRecord && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs print:static print:inset-auto print:block print:bg-white print:p-0"
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-modal-title"
          onClick={() => setSelectedRecord(null)}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 shadow-2xl dark:border-slate-800 dark:bg-slate-950 print:max-h-none print:max-w-none print:overflow-visible print:border-0 print:bg-white print:shadow-none"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 bg-white px-6 py-4 dark:border-slate-800 dark:bg-slate-900 print:px-0">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Briefcase className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
                  <h2
                    id="report-modal-title"
                    className="truncate text-base font-bold text-slate-900 dark:text-white"
                  >
                    {selectedRecord.jobTitle || "Target Role"}
                    {selectedRecord.companyName
                      ? ` at ${selectedRecord.companyName}`
                      : ""}
                  </h2>
                </div>
                <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
                  {selectedRecord.fileName} &bull; Analyzed on{" "}
                  {formatDate(selectedRecord.createdAt)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                aria-label="Close report"
                className="cursor-pointer rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white print:hidden"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto p-6 print:overflow-visible print:px-0">
              {selectedRecord.jobDescription && (
                <details className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/60 print:hidden">
                  <summary className="cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Target Job Description
                  </summary>
                  <p className="mt-3 whitespace-pre-wrap text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {selectedRecord.jobDescription}
                  </p>
                </details>
              )}

              <AnalysisResults
                result={selectedRecord.analysis}
                isAnalyzing={false}
                error={null}
                hasUploadedResume={true}
                resumeText={selectedRecord.resumeText}
                jobTitle={selectedRecord.jobTitle}
                companyName={selectedRecord.companyName}
                jobDescription={selectedRecord.jobDescription}
                fileName={selectedRecord.fileName}
                createdAt={selectedRecord.createdAt}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
