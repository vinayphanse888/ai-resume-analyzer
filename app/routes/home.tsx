import { useCallback, useState, type FormEvent } from "react";
import type { Route } from "./+types/home";
import {
  ArrowRight,
  BookmarkCheck,
  Briefcase,
  Building2,
  Loader2,
  Sparkles,
} from "lucide-react";
import { Link } from "react-router";
import { AnalysisResults } from "~/components/AnalysisResults";
import { AuthGuard } from "~/components/AuthGuard";
import { Navbar } from "~/components/Navbar";
import {
  ResumeUploader,
  type UploadedResumeData,
} from "~/components/ResumeUploader";
import { usePuterAuth } from "~/context/PuterAuthContext";
import {
  analyzeResumeWithAI,
  saveAnalysisRecord,
  type ResumeAnalysisResult,
} from "~/lib/puter";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "AI Resume Analyzer" },
    {
      name: "description",
      content:
        "Analyze resumes against job descriptions with AI-powered ATS scoring and actionable feedback.",
    },
  ];
}

function createRecordId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function formatAnalysisError(err: unknown): string {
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
  return "Unable to complete resume analysis. Please try again.";
}

export default function Home() {
  const { user } = usePuterAuth();

  const [uploadedResume, setUploadedResume] =
    useState<UploadedResumeData | null>(null);
  const [isResumeProcessing, setIsResumeProcessing] = useState(false);

  const [companyName, setCompanyName] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [jobDescription, setJobDescription] = useState("");

  const [analysisResult, setAnalysisResult] =
    useState<ResumeAnalysisResult | null>(null);
  const [analyzedContext, setAnalyzedContext] = useState<{
    resumeText: string;
    jobTitle: string;
    companyName: string;
    jobDescription: string;
    fileName: string;
    createdAt: string;
  } | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [savedRecordId, setSavedRecordId] = useState<string | null>(null);
  const [saveWarning, setSaveWarning] = useState<string | null>(null);

  const canAnalyze =
    Boolean(uploadedResume) &&
    jobDescription.trim().length > 0 &&
    !isResumeProcessing &&
    !isAnalyzing;

  const runAnalysis = useCallback(async () => {
    if (!uploadedResume || !jobDescription.trim() || isResumeProcessing) {
      return;
    }

    const trimmedJobTitle = jobTitle.trim();
    const trimmedCompany = companyName.trim();
    const trimmedDescription = jobDescription.trim();

    setIsAnalyzing(true);
    setAnalysisError(null);
    setSavedRecordId(null);
    setSaveWarning(null);

    try {
      const result = await analyzeResumeWithAI({
        resumeText: uploadedResume.resumeText,
        jobTitle: trimmedJobTitle,
        companyName: trimmedCompany,
        jobDescription: trimmedDescription,
      });
      const analyzedAt = new Date().toISOString();
      setAnalysisResult(result);
      setAnalyzedContext({
        resumeText: uploadedResume.resumeText,
        jobTitle: trimmedJobTitle,
        companyName: trimmedCompany,
        jobDescription: trimmedDescription,
        fileName: uploadedResume.fileName,
        createdAt: analyzedAt,
      });

      try {
        const recordId = createRecordId();
        await saveAnalysisRecord({
          id: recordId,
          createdAt: analyzedAt,
          jobTitle: trimmedJobTitle,
          companyName: trimmedCompany,
          jobDescription: trimmedDescription,
          fileName: uploadedResume.fileName,
          pdfPath: uploadedResume.pdfItem.path,
          previewPath: uploadedResume.previewItem.path,
          resumeText: uploadedResume.resumeText,
          analysis: result,
        });
        setSavedRecordId(recordId);
      } catch (saveErr) {
        console.error("Failed to save analysis record to puter.kv:", saveErr);
        setSaveWarning("Analysis completed, but saving to history failed.");
      }
    } catch (err) {
      setAnalysisError(formatAnalysisError(err));
    } finally {
      setIsAnalyzing(false);
    }
  }, [
    uploadedResume,
    jobDescription,
    isResumeProcessing,
    jobTitle,
    companyName,
  ]);

  const handleAnalyzeSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canAnalyze) return;
    void runAnalysis();
  };

  const handleResumeReady = (data: UploadedResumeData) => {
    setUploadedResume(data);
    setAnalysisResult(null);
    setAnalyzedContext(null);
    setAnalysisError(null);
    setSavedRecordId(null);
    setSaveWarning(null);
  };

  const handleResumeClear = () => {
    setUploadedResume(null);
    setAnalysisResult(null);
    setAnalyzedContext(null);
    setAnalysisError(null);
    setSavedRecordId(null);
    setSaveWarning(null);
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8 print:max-w-none print:p-0">
        <AuthGuard>
          <section className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between print:hidden">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                Resume Analysis Workspace
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
                Upload a PDF resume and provide target role details to evaluate
                ATS compatibility, skill alignment, and improvement
                opportunities.
              </p>
            </div>
            {user && (
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Signed in as{" "}
                <span className="text-slate-900 dark:text-slate-200">
                  {user.username}
                </span>
              </p>
            )}
          </section>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 print:block">
            <section className="space-y-6 lg:col-span-5 print:hidden">
              <ResumeUploader
                uploadedResume={uploadedResume}
                onResumeReady={handleResumeReady}
                onResumeClear={handleResumeClear}
                onProcessingChange={setIsResumeProcessing}
              />

              <form
                onSubmit={handleAnalyzeSubmit}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900/60"
              >
                <div className="mb-5 flex items-center gap-2">
                  <Briefcase className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Target Job Details
                  </h2>
                </div>

                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="job-title"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      Job Title
                    </label>
                    <div className="relative mt-1.5">
                      <input
                        id="job-title"
                        name="jobTitle"
                        type="text"
                        value={jobTitle}
                        onChange={(e) => setJobTitle(e.target.value)}
                        placeholder="e.g. Senior Frontend Engineer"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-800 dark:bg-slate-950/60 dark:text-white dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:focus:bg-slate-950"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="company-name"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      Company Name
                    </label>
                    <div className="relative mt-1.5">
                      <Building2 className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                      <input
                        id="company-name"
                        name="companyName"
                        type="text"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="e.g. Acme Corp"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-800 dark:bg-slate-950/60 dark:text-white dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:focus:bg-slate-950"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="job-description"
                        className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                      >
                        Job Description <span className="text-rose-500">*</span>
                      </label>
                      <span className="text-[11px] text-slate-400 dark:text-slate-500">
                        {jobDescription.trim().length} chars
                      </span>
                    </div>
                    <textarea
                      id="job-description"
                      name="jobDescription"
                      rows={6}
                      required
                      value={jobDescription}
                      onChange={(e) => setJobDescription(e.target.value)}
                      placeholder="Paste the job responsibilities, requirements, and preferred skills..."
                      className="mt-1.5 w-full resize-y rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-800 dark:bg-slate-950/60 dark:text-white dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:focus:bg-slate-950"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={!canAnalyze}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
                  >
                    {isAnalyzing ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Analyzing Resume...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" />
                        <span>Analyze Resume</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </section>

            <section className="space-y-4 lg:col-span-7 print:col-span-12">
              {savedRecordId && !isAnalyzing && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200/80 bg-emerald-50/80 px-4 py-2.5 text-xs text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300 print:hidden">
                  <span className="inline-flex items-center gap-2 font-medium">
                    <BookmarkCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    Saved to History
                  </span>
                  <Link
                    to="/history"
                    className="inline-flex items-center gap-1 font-semibold underline-offset-2 hover:underline"
                  >
                    <span>View History</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              )}

              {saveWarning && !isAnalyzing && (
                <div className="rounded-xl border border-amber-200/80 bg-amber-50/80 px-4 py-2.5 text-xs font-medium text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300 print:hidden">
                  {saveWarning}
                </div>
              )}

              <AnalysisResults
                result={analysisResult}
                isAnalyzing={isAnalyzing}
                error={analysisError}
                hasUploadedResume={Boolean(uploadedResume)}
                resumeText={analyzedContext?.resumeText ?? uploadedResume?.resumeText}
                jobTitle={analyzedContext?.jobTitle ?? jobTitle}
                companyName={analyzedContext?.companyName ?? companyName}
                jobDescription={analyzedContext?.jobDescription ?? jobDescription}
                fileName={analyzedContext?.fileName ?? uploadedResume?.fileName}
                createdAt={analyzedContext?.createdAt}
                onRetry={() => void runAnalysis()}
              />
            </section>
          </div>
        </AuthGuard>
      </main>
    </div>
  );
}
