import { useState, type ComponentType } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronDown,
  Cpu,
  FileDown,
  FileText,
  LayoutList,
  Loader2,
  MessageSquareText,
  Printer,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Tag,
} from "lucide-react";
import { downloadMarkdownReport } from "~/lib/exportReport";
import type {
  ATSTip,
  DetailedTip,
  InterviewQuestion,
  ResumeAnalysisResult,
  RewrittenBullet,
} from "~/lib/puter";
import { BulletOptimizer } from "./BulletOptimizer";
import { CoverLetterGenerator } from "./CoverLetterGenerator";
import { InterviewPrep } from "./InterviewPrep";

interface AnalysisResultsProps {
  result: ResumeAnalysisResult | null;
  isAnalyzing: boolean;
  error: string | null;
  hasUploadedResume: boolean;
  resumeText?: string;
  jobTitle?: string;
  companyName?: string;
  jobDescription?: string;
  fileName?: string;
  createdAt?: string;
  onRetry?: () => void;
}

type CategoryKey = "ATS" | "toneAndStyle" | "content" | "structure" | "skills";

interface AccordionCategory {
  key: CategoryKey;
  title: string;
  description: string;
  icon: ComponentType<{ className?: string }>;
  score: number;
  tips: Array<ATSTip | DetailedTip>;
}

function getScorePalette(score: number) {
  if (score >= 75) {
    return {
      label: "Strong Match",
      stroke: "stroke-emerald-500",
      text: "text-emerald-600 dark:text-emerald-400",
      badge:
        "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300",
    };
  }
  if (score >= 50) {
    return {
      label: "Moderate Match",
      stroke: "stroke-amber-500",
      text: "text-amber-600 dark:text-amber-400",
      badge:
        "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300",
    };
  }
  return {
    label: "Needs Work",
    stroke: "stroke-rose-500",
    text: "text-rose-600 dark:text-rose-400",
    badge:
      "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300",
  };
}

function ScoreGauge({ score }: { score: number }) {
  const palette = getScorePalette(score);
  const size = 112;
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.max(0, Math.min(100, score));
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-label={`Overall score ${score} out of 100`}
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className="stroke-slate-200 dark:stroke-slate-800"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className={`${palette.stroke} transition-all duration-700 ease-out`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className={`text-2xl font-bold tracking-tight ${palette.text}`}>
          {score}
        </span>
        <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
          / 100
        </span>
      </div>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8 dark:border-slate-800 dark:bg-slate-900/60">
      <div className="flex items-center gap-3 border-b border-slate-200/80 pb-5 dark:border-slate-800/80">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Analyzing Resume with Puter AI
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Evaluating ATS compatibility, keyword match, structure, and impact...
          </p>
        </div>
      </div>

      <div className="mt-6 space-y-5 animate-pulse">
        <div className="flex items-center gap-6 rounded-2xl border border-slate-200/70 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-950/40">
          <div className="h-24 w-24 shrink-0 rounded-full bg-slate-200 dark:bg-slate-800" />
          <div className="flex-1 space-y-2.5">
            <div className="h-4 w-36 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-3 w-52 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="flex gap-2 pt-1">
              <div className="h-6 w-24 rounded-full bg-slate-200 dark:bg-slate-800" />
              <div className="h-6 w-28 rounded-full bg-slate-200 dark:bg-slate-800" />
            </div>
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="h-4 w-32 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="flex flex-wrap gap-2">
            <div className="h-7 w-20 rounded-full bg-slate-200 dark:bg-slate-800" />
            <div className="h-7 w-28 rounded-full bg-slate-200 dark:bg-slate-800" />
            <div className="h-7 w-24 rounded-full bg-slate-200 dark:bg-slate-800" />
            <div className="h-7 w-16 rounded-full bg-slate-200 dark:bg-slate-800" />
          </div>
        </div>

        <div className="space-y-3 pt-1">
          {[1, 2, 3, 4, 5].map((idx) => (
            <div
              key={idx}
              className="h-14 rounded-xl border border-slate-200/70 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/40"
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export function AnalysisResults({
  result,
  isAnalyzing,
  error,
  hasUploadedResume,
  resumeText,
  jobTitle,
  companyName,
  jobDescription,
  fileName,
  createdAt,
  onRetry,
}: AnalysisResultsProps) {
  const [openSections, setOpenSections] = useState<Record<CategoryKey, boolean>>({
    ATS: true,
    toneAndStyle: false,
    content: true,
    structure: false,
    skills: false,
  });
  const [rewrittenBullets, setRewrittenBullets] = useState<
    RewrittenBullet[] | null
  >(null);
  const [coverLetter, setCoverLetter] = useState<string | null>(null);
  const [interviewQuestions, setInterviewQuestions] = useState<
    InterviewQuestion[] | null
  >(null);

  if (isAnalyzing) {
    return <LoadingSkeleton />;
  }

  if (error) {
    return (
      <div className="flex h-full min-h-[380px] flex-col items-center justify-center rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-xs dark:border-rose-900/60 dark:bg-slate-900/60">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
          <AlertCircle className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
          Analysis Failed
        </h2>
        <p className="mt-2 max-w-md text-sm text-rose-600 dark:text-rose-300">
          {error}
        </p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-500"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Retry Analysis</span>
          </button>
        )}
      </div>
    );
  }

  if (!result) {
    return (
      <div className="flex h-full min-h-[380px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900/60">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
          <Sparkles className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
          Analysis Results
        </h2>
        <p className="mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">
          {hasUploadedResume
            ? "Your resume is uploaded and text has been extracted. Add a target job description and click Analyze Resume to generate AI feedback."
            : "Upload a PDF resume and enter the target job description to receive an AI-powered ATS score, missing keyword insights, and section-by-section recommendations."}
        </p>
      </div>
    );
  }

  const overallPalette = getScorePalette(result.overallScore);
  const atsPalette = getScorePalette(result.ATS.score);

  const categories: AccordionCategory[] = [
    {
      key: "ATS",
      title: "ATS Compatibility",
      description: "Automated parser readability and keyword indexing",
      icon: ShieldCheck,
      score: result.ATS.score,
      tips: result.ATS.tips,
    },
    {
      key: "toneAndStyle",
      title: "Tone & Style",
      description: "Action verbs, clarity, and professional phrasing",
      icon: MessageSquareText,
      score: result.toneAndStyle.score,
      tips: result.toneAndStyle.tips,
    },
    {
      key: "content",
      title: "Content & Impact",
      description: "Quantified achievements and role relevance",
      icon: FileText,
      score: result.content.score,
      tips: result.content.tips,
    },
    {
      key: "structure",
      title: "Structure",
      description: "Section hierarchy, scannability, and layout balance",
      icon: LayoutList,
      score: result.structure.score,
      tips: result.structure.tips,
    },
    {
      key: "skills",
      title: "Skills Match",
      description: "Technical and domain alignment with the role",
      icon: Cpu,
      score: result.skills.score,
      tips: result.skills.tips,
    },
  ];

  const toggleSection = (key: CategoryKey) => {
    setOpenSections((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const roleSummary =
    jobTitle?.trim() || companyName?.trim()
      ? `${jobTitle?.trim() || "Target Role"}${
          companyName?.trim() ? ` at ${companyName.trim()}` : ""
        }`
      : "Target Role Evaluation";

  const handleDownloadMarkdown = () => {
    downloadMarkdownReport({
      analysis: result,
      jobTitle,
      companyName,
      fileName,
      createdAt,
      rewrittenBullets,
      coverLetter,
      interviewQuestions,
    });
  };

  const handleExportPdf = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Export Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900/60 print:hidden">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-slate-900 dark:text-white">
            Export Report
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Save the full feedback report as Markdown or print-ready PDF
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <FileDown className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>Download .md</span>
          </button>

          <button
            type="button"
            onClick={handleExportPdf}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-500"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Export PDF</span>
          </button>
        </div>
      </div>

      {/* Overall Score & ATS Badge Header */}
      <div className="print-avoid-break rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900/60">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <ScoreGauge score={result.overallScore} />

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${overallPalette.badge}`}
              >
                <Award className="h-3.5 w-3.5" />
                {overallPalette.label}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${atsPalette.badge}`}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                ATS Score: {result.ATS.score}/100
              </span>
            </div>

            <h2 className="mt-2.5 truncate text-lg font-bold text-slate-900 dark:text-white">
              {roleSummary}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Combined evaluation across ATS compatibility, tone &amp; style,
              content impact, structure, and skills match.
            </p>
          </div>
        </div>
      </div>

      {/* Missing Keywords */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900/60">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Tag className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Missing Keywords
            </h3>
          </div>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {result.missingKeywords.length}{" "}
            {result.missingKeywords.length === 1 ? "keyword" : "keywords"}
          </span>
        </div>

        {result.missingKeywords.length > 0 ? (
          <div className="mt-3.5 flex flex-wrap gap-2">
            {result.missingKeywords.map((keyword) => (
              <span
                key={keyword}
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50/80 px-3 py-1 text-xs font-medium text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300"
              >
                <AlertTriangle className="h-3 w-3 shrink-0" />
                {keyword}
              </span>
            ))}
          </div>
        ) : (
          <p className="mt-3 flex items-center gap-2 text-xs font-medium text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            All key job description keywords appear to be represented in your
            resume.
          </p>
        )}
      </div>

      {/* Expandable Category Accordions */}
      <div className="space-y-3">
        {categories.map((category) => {
          const Icon = category.icon;
          const isOpen = openSections[category.key];
          const categoryPalette = getScorePalette(category.score);
          const goodTips = category.tips.filter((t) => t.type === "good");
          const improveTips = category.tips.filter((t) => t.type === "improve");

          return (
            <div
              key={category.key}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900/60"
            >
              <button
                type="button"
                onClick={() => toggleSection(category.key)}
                aria-expanded={isOpen}
                className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-slate-50/80 dark:hover:bg-slate-900"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                        {category.title}
                      </h3>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${categoryPalette.badge}`}
                      >
                        {category.score}/100
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                      {goodTips.length} good &bull; {improveTips.length} to
                      improve &mdash; {category.description}
                    </p>
                  </div>
                </div>

                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 print:hidden ${
                    isOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              <div
                className={
                  isOpen
                    ? "space-y-4 border-t border-slate-200/80 bg-slate-50/40 px-5 py-4 dark:border-slate-800/80 dark:bg-slate-950/30"
                    : "hidden space-y-4 border-t border-slate-200/80 bg-slate-50/40 px-5 py-4 print:block dark:border-slate-800/80 dark:bg-slate-950/30"
                }
              >
                {category.tips.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    No specific feedback items returned for this category.
                  </p>
                ) : (
                  <>
                    {goodTips.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                          Strengths (Good)
                        </p>
                        <ul className="space-y-2">
                          {goodTips.map((item, idx) => (
                            <li
                              key={`good-${idx}`}
                              className="flex items-start gap-2.5 rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-3.5 dark:border-emerald-900/50 dark:bg-emerald-950/25"
                            >
                              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-slate-900 dark:text-white">
                                  {item.tip}
                                </p>
                                {"explanation" in item &&
                                  item.explanation && (
                                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                                      {item.explanation}
                                    </p>
                                  )}
                              </div>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {improveTips.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                          Needs Improvement
                        </p>
                        <ul className="space-y-2">
                          {improveTips.map((item, idx) => (
                            <li
                              key={`improve-${idx}`}
                              className="flex items-start gap-2.5 rounded-xl border border-amber-200/80 bg-amber-50/60 p-3.5 dark:border-amber-900/50 dark:bg-amber-950/25"
                            >
                              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-slate-900 dark:text-white">
                                  {item.tip}
                                </p>
                                {"explanation" in item &&
                                  item.explanation && (
                                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                                      {item.explanation}
                                    </p>
                                  )}
                              </div>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* AI Bullet-Point Rewriter ("Fix My Resume") */}
      {resumeText?.trim() && jobDescription?.trim() && (
        <>
          <BulletOptimizer
            resumeText={resumeText}
            jobTitle={jobTitle ?? ""}
            companyName={companyName ?? ""}
            jobDescription={jobDescription}
            missingKeywords={result.missingKeywords}
            analysisResult={result}
            onBulletsChange={setRewrittenBullets}
          />

          <CoverLetterGenerator
            resumeText={resumeText}
            jobTitle={jobTitle ?? ""}
            companyName={companyName ?? ""}
            jobDescription={jobDescription}
            analysisResult={result}
            onCoverLetterChange={setCoverLetter}
          />

          <InterviewPrep
            resumeText={resumeText}
            jobTitle={jobTitle ?? ""}
            companyName={companyName ?? ""}
            jobDescription={jobDescription}
            missingKeywords={result.missingKeywords}
            analysisResult={result}
            onQuestionsChange={setInterviewQuestions}
          />
        </>
      )}
    </div>
  );
}
