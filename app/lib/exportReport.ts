import type {
  ATSTip,
  DetailedTip,
  InterviewQuestion,
  ResumeAnalysisResult,
  RewrittenBullet,
} from "./puter";

export interface FormatAnalysisMarkdownInput {
  analysis: ResumeAnalysisResult;
  jobTitle?: string;
  companyName?: string;
  fileName?: string;
  createdAt?: string;
  rewrittenBullets?: RewrittenBullet[] | null;
  coverLetter?: string | null;
  interviewQuestions?: InterviewQuestion[] | null;
}

function formatReportDate(createdAt?: string): string {
  const date = createdAt ? new Date(createdAt) : new Date();
  if (Number.isNaN(date.getTime())) {
    return new Date().toLocaleDateString();
  }
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function formatCategoryMarkdown(
  title: string,
  score: number,
  tips: Array<ATSTip | DetailedTip>,
): string[] {
  const lines: string[] = [`### ${title} (${score}/100)`, ""];
  const goodTips = tips.filter((tip) => tip.type === "good");
  const improveTips = tips.filter((tip) => tip.type === "improve");

  if (goodTips.length > 0) {
    lines.push("**Strengths (Good):**");
    for (const item of goodTips) {
      const explanation =
        "explanation" in item && item.explanation
          ? ` — ${item.explanation}`
          : "";
      lines.push(`- [Good] **${item.tip}**${explanation}`);
    }
    lines.push("");
  }

  if (improveTips.length > 0) {
    lines.push("**Needs Improvement:**");
    for (const item of improveTips) {
      const explanation =
        "explanation" in item && item.explanation
          ? ` — ${item.explanation}`
          : "";
      lines.push(`- [Improve] **${item.tip}**${explanation}`);
    }
    lines.push("");
  }

  if (goodTips.length === 0 && improveTips.length === 0) {
    lines.push("_No specific feedback items recorded._", "");
  }

  return lines;
}

/**
 * Compiles the full resume analysis report (including any generated bullet
 * rewrites, cover letter, and interview prep questions) into clean Markdown.
 */
export function formatAnalysisAsMarkdown({
  analysis,
  jobTitle,
  companyName,
  fileName,
  createdAt,
  rewrittenBullets,
  coverLetter,
  interviewQuestions,
}: FormatAnalysisMarkdownInput): string {
  const roleLabel = jobTitle?.trim() || "Target Role";
  const companyLabel = companyName?.trim() || "Not specified";
  const fileLabel = fileName?.trim() || "Uploaded Resume";
  const dateLabel = formatReportDate(createdAt);

  const lines: string[] = [
    `# Resume Analysis Report: ${roleLabel}`,
    "",
    `- **Target Role:** ${roleLabel}`,
    `- **Company:** ${companyLabel}`,
    `- **Resume File:** ${fileLabel}`,
    `- **Date:** ${dateLabel}`,
    `- **Overall Score:** ${analysis.overallScore}/100`,
    `- **ATS Score:** ${analysis.ATS.score}/100`,
    "",
    "---",
    "",
    "## Missing Keywords",
    "",
  ];

  if (analysis.missingKeywords.length > 0) {
    lines.push(analysis.missingKeywords.map((kw) => `\`${kw}\``).join(", "), "");
  } else {
    lines.push(
      "All key job description keywords appear to be represented in the resume.",
      "",
    );
  }

  lines.push("## Section-by-Section Breakdown", "");
  lines.push(
    ...formatCategoryMarkdown(
      "ATS Compatibility",
      analysis.ATS.score,
      analysis.ATS.tips,
    ),
    ...formatCategoryMarkdown(
      "Tone & Style",
      analysis.toneAndStyle.score,
      analysis.toneAndStyle.tips,
    ),
    ...formatCategoryMarkdown(
      "Content & Impact",
      analysis.content.score,
      analysis.content.tips,
    ),
    ...formatCategoryMarkdown(
      "Structure",
      analysis.structure.score,
      analysis.structure.tips,
    ),
    ...formatCategoryMarkdown(
      "Skills Match",
      analysis.skills.score,
      analysis.skills.tips,
    ),
  );

  if (rewrittenBullets && rewrittenBullets.length > 0) {
    lines.push(
      "---",
      "",
      '## AI Bullet-Point Rewrites ("Fix My Resume")',
      "",
    );
    rewrittenBullets.forEach((bullet, index) => {
      lines.push(`### Rewrite ${index + 1}`);
      lines.push(`- **Original:** ${bullet.original}`);
      lines.push(`- **Improved:** ${bullet.improved}`);
      if (bullet.keywordsAdded.length > 0) {
        lines.push(
          `- **Keywords Added:** ${bullet.keywordsAdded.map((kw) => `\`${kw}\``).join(", ")}`,
        );
      }
      if (bullet.reason) {
        lines.push(`- **Why It Scores Higher:** ${bullet.reason}`);
      }
      lines.push("");
    });
  }

  if (coverLetter && coverLetter.trim().length > 0) {
    lines.push("---", "", "## Tailored Cover Letter", "", coverLetter.trim(), "");
  }

  if (interviewQuestions && interviewQuestions.length > 0) {
    lines.push("---", "", "## AI Mock Interview Prep Questions", "");
    interviewQuestions.forEach((item, index) => {
      lines.push(
        `### ${index + 1}. [${item.category} | ${item.difficulty}] ${item.question}`,
      );
      if (item.whyTheyAsk) {
        lines.push(`- **Why They Ask:** ${item.whyTheyAsk}`);
      }
      if (item.talkingPoints.length > 0) {
        lines.push("- **Answer Strategy & Talking Points:**");
        for (const point of item.talkingPoints) {
          lines.push(`  - ${point}`);
        }
      }
      lines.push("");
    });
  }

  return lines.join("\n").trim() + "\n";
}

export function buildMarkdownReportFilename(jobTitle?: string): string {
  const sanitized = (jobTitle ?? "")
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return `${sanitized || "Resume_Analysis"}_Resume_Report.md`;
}

export function downloadMarkdownReport(
  input: FormatAnalysisMarkdownInput,
): void {
  const markdown = formatAnalysisAsMarkdown(input);
  const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = buildMarkdownReportFilename(input.jobTitle);
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
