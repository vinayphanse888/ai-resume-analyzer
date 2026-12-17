import type { ChatMessage, FSItem, Puter } from "@heyputer/puter.js";

let cachedPuter: Puter | null = null;

export const PUTER_RESUMES_DIR = "resumes";

export interface UploadedResumeAssets {
  pdfItem: FSItem;
  previewItem: FSItem;
}

export interface ATSTip {
  type: "good" | "improve";
  tip: string;
}

export interface DetailedTip {
  type: "good" | "improve";
  tip: string;
  explanation: string;
}

export interface ResumeAnalysisResult {
  overallScore: number;
  ATS: {
    score: number;
    tips: ATSTip[];
  };
  toneAndStyle: {
    score: number;
    tips: DetailedTip[];
  };
  content: {
    score: number;
    tips: DetailedTip[];
  };
  structure: {
    score: number;
    tips: DetailedTip[];
  };
  skills: {
    score: number;
    tips: DetailedTip[];
  };
  missingKeywords: string[];
}

export interface AnalyzeResumeInput {
  resumeText: string;
  jobTitle: string;
  companyName: string;
  jobDescription: string;
}

export interface RewrittenBullet {
  original: string;
  improved: string;
  reason: string;
  keywordsAdded: string[];
}

export interface OptimizeBulletsInput {
  resumeText: string;
  jobTitle: string;
  companyName: string;
  jobDescription: string;
  missingKeywords: string[];
}

export type CoverLetterTone = "professional" | "enthusiastic" | "concise";

export interface GenerateCoverLetterInput {
  resumeText: string;
  jobTitle: string;
  companyName: string;
  jobDescription: string;
  tone?: CoverLetterTone;
}

export type InterviewQuestionCategory =
  | "Technical"
  | "Behavioral"
  | "Gap / Role-Specific";

export type InterviewQuestionDifficulty = "Medium" | "Hard";

export interface InterviewQuestion {
  id: string;
  category: InterviewQuestionCategory;
  difficulty: InterviewQuestionDifficulty;
  question: string;
  whyTheyAsk: string;
  talkingPoints: string[];
}

export interface GenerateInterviewQuestionsInput {
  resumeText: string;
  jobTitle: string;
  companyName: string;
  jobDescription: string;
  missingKeywords: string[];
}

export interface SavedResumeAnalysis {
  id: string;
  createdAt: string;
  jobTitle: string;
  companyName: string;
  jobDescription: string;
  fileName: string;
  pdfPath: string;
  previewPath: string;
  resumeText: string;
  analysis: ResumeAnalysisResult;
}

export const RESUME_HISTORY_UPDATED_EVENT = "resume-history-updated";

const RESUME_ANALYSIS_KEY_PREFIX = "resume_analysis:";
const RESUME_ANALYSIS_IDS_KEY = "resume_analysis_ids";

/**
 * Lazily loads the Puter.js v2 SDK in browser environments.
 * Safe to import from React Router SSR modules without executing browser-only code on the server.
 */
export async function getPuter(): Promise<Puter> {
  if (typeof window === "undefined") {
    throw new Error("Puter.js can only be initialized in the browser.");
  }

  if (cachedPuter) {
    return cachedPuter;
  }

  const { puter } = await import("@heyputer/puter.js");
  cachedPuter = puter;
  return puter;
}

/**
 * Ensures the `/resumes` folder exists under the user's Puter storage root and
 * uploads both the original PDF and the rendered PNG preview image.
 */
export async function uploadResumeAssets(
  pdfFile: File,
  previewFile: File,
): Promise<UploadedResumeAssets> {
  const puter = await getPuter();

  try {
    await puter.fs.stat(PUTER_RESUMES_DIR);
  } catch {
    await puter.fs
      .mkdir(PUTER_RESUMES_DIR, { createMissingParents: true })
      .catch(() => undefined);
  }

  type PuterUploadFn = (
    items: File[],
    dirPath?: string,
    options?: { createMissingParents?: boolean; dedupeName?: boolean },
  ) => Promise<FSItem | FSItem[]>;

  const result = await (puter.fs.upload as unknown as PuterUploadFn).call(
    puter.fs,
    [pdfFile, previewFile],
    PUTER_RESUMES_DIR,
    {
      createMissingParents: true,
      dedupeName: true,
    },
  );

  const items = Array.isArray(result) ? result : [result];
  const [pdfItem, previewItem] = items;

  if (!pdfItem || !previewItem) {
    throw new Error("Puter cloud upload did not return both uploaded files.");
  }

  return { pdfItem, previewItem };
}

function extractMessageText(message?: ChatMessage): string {
  if (!message) return "";
  const { content } = message;

  if (typeof content === "string") {
    return content;
  }

  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === "string") return part;
        if (part && typeof part === "object" && "text" in part) {
          return typeof part.text === "string" ? part.text : "";
        }
        return "";
      })
      .join("\n");
  }

  if (content && typeof content === "object" && "text" in content) {
    return typeof content.text === "string" ? content.text : "";
  }

  return "";
}

function stripMarkdownCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const fencedMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fencedMatch) {
    return fencedMatch[1].trim();
  }
  return trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

function parseJsonResponse(rawText: string): unknown {
  const cleaned = stripMarkdownCodeFences(rawText);

  try {
    return JSON.parse(cleaned);
  } catch {
    const firstBracket = cleaned.indexOf("[");
    const lastBracket = cleaned.lastIndexOf("]");
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");

    const hasArray = firstBracket !== -1 && lastBracket > firstBracket;
    const hasObject = firstBrace !== -1 && lastBrace > firstBrace;

    if (hasArray && (!hasObject || firstBracket < firstBrace)) {
      return JSON.parse(cleaned.slice(firstBracket, lastBracket + 1));
    }
    if (hasObject) {
      return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
    }
    throw new Error("AI response did not contain valid JSON.");
  }
}

function clampScore(value: unknown): number {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function normalizeATSTips(rawTips: unknown): ATSTip[] {
  if (!Array.isArray(rawTips)) return [];
  return rawTips
    .filter((item): item is Record<string, unknown> =>
      Boolean(item && typeof item === "object"),
    )
    .map((item) => ({
      type: item.type === "good" ? ("good" as const) : ("improve" as const),
      tip: typeof item.tip === "string" ? item.tip.trim() : "",
    }))
    .filter((item) => item.tip.length > 0);
}

function normalizeDetailedTips(rawTips: unknown): DetailedTip[] {
  if (!Array.isArray(rawTips)) return [];
  return rawTips
    .filter((item): item is Record<string, unknown> =>
      Boolean(item && typeof item === "object"),
    )
    .map((item) => ({
      type: item.type === "good" ? ("good" as const) : ("improve" as const),
      tip: typeof item.tip === "string" ? item.tip.trim() : "",
      explanation:
        typeof item.explanation === "string" ? item.explanation.trim() : "",
    }))
    .filter((item) => item.tip.length > 0);
}

function normalizeAnalysisResult(data: unknown): ResumeAnalysisResult {
  if (!data || typeof data !== "object") {
    throw new Error("AI returned an unexpected analysis format.");
  }

  const record = data as Record<string, unknown>;
  const atsRaw = (record.ATS ?? {}) as Record<string, unknown>;
  const toneRaw = (record.toneAndStyle ?? {}) as Record<string, unknown>;
  const contentRaw = (record.content ?? {}) as Record<string, unknown>;
  const structureRaw = (record.structure ?? {}) as Record<string, unknown>;
  const skillsRaw = (record.skills ?? {}) as Record<string, unknown>;

  const missingKeywords = Array.isArray(record.missingKeywords)
    ? record.missingKeywords
        .filter((kw): kw is string => typeof kw === "string")
        .map((kw) => kw.trim())
        .filter(Boolean)
    : [];

  return {
    overallScore: clampScore(record.overallScore),
    ATS: {
      score: clampScore(atsRaw.score),
      tips: normalizeATSTips(atsRaw.tips),
    },
    toneAndStyle: {
      score: clampScore(toneRaw.score),
      tips: normalizeDetailedTips(toneRaw.tips),
    },
    content: {
      score: clampScore(contentRaw.score),
      tips: normalizeDetailedTips(contentRaw.tips),
    },
    structure: {
      score: clampScore(structureRaw.score),
      tips: normalizeDetailedTips(structureRaw.tips),
    },
    skills: {
      score: clampScore(skillsRaw.score),
      tips: normalizeDetailedTips(skillsRaw.tips),
    },
    missingKeywords,
  };
}

function buildResumeAnalysisPrompt({
  resumeText,
  jobTitle,
  companyName,
  jobDescription,
}: AnalyzeResumeInput): string {
  const roleLabel = jobTitle.trim() || "Not specified";
  const companyLabel = companyName.trim() || "Not specified";

  return `You are an expert ATS (Applicant Tracking System) evaluator and senior technical recruiter.
Analyze the candidate's resume below against the target job details and provide an honest, thorough, actionable evaluation.

Return ONLY valid JSON — no markdown, no code fences, no commentary before or after the JSON object.

The JSON must match this exact schema:
{
  "overallScore": <integer 0-100>,
  "ATS": {
    "score": <integer 0-100>,
    "tips": [
      { "type": "good" | "improve", "tip": "<concise ATS tip>" }
    ]
  },
  "toneAndStyle": {
    "score": <integer 0-100>,
    "tips": [
      { "type": "good" | "improve", "tip": "<short summary>", "explanation": "<specific actionable explanation>" }
    ]
  },
  "content": {
    "score": <integer 0-100>,
    "tips": [
      { "type": "good" | "improve", "tip": "<short summary>", "explanation": "<specific actionable explanation>" }
    ]
  },
  "structure": {
    "score": <integer 0-100>,
    "tips": [
      { "type": "good" | "improve", "tip": "<short summary>", "explanation": "<specific actionable explanation>" }
    ]
  },
  "skills": {
    "score": <integer 0-100>,
    "tips": [
      { "type": "good" | "improve", "tip": "<short summary>", "explanation": "<specific actionable explanation>" }
    ]
  },
  "missingKeywords": ["<important skill, tool, or keyword from the job description missing from the resume>"]
}

Evaluation rules:
- Provide 3 to 5 balanced tips per category, mixing genuine strengths ("good") and concrete improvements ("improve") grounded in the resume text.
- Be realistic and strict with scoring: reserve 85+ for genuinely strong alignment, 65-84 for solid matches with clear gaps, and below 65 when key requirements are missing.
- Keep "missingKeywords" focused on high-signal technical skills, tools, certifications, or domain terms present in the job description but absent from the resume.

Target Job Title: ${roleLabel}
Target Company: ${companyLabel}

Target Job Description:
"""
${jobDescription.trim()}
"""

Candidate Resume Text:
"""
${resumeText.trim()}
"""`;
}

/**
 * Evaluates a candidate's extracted resume text against a target job description
 * using `puter.ai.chat()` and returns a strictly parsed `ResumeAnalysisResult`.
 */
export async function analyzeResumeWithAI(
  input: AnalyzeResumeInput,
): Promise<ResumeAnalysisResult> {
  const puter = await getPuter();
  const prompt = buildResumeAnalysisPrompt(input);

  const response = await puter.ai.chat(prompt, {
    normalize: true,
  });

  const rawText = extractMessageText(response?.message);
  if (!rawText.trim()) {
    throw new Error("Puter AI returned an empty response.");
  }

  const parsed = parseJsonResponse(rawText);
  return normalizeAnalysisResult(parsed);
}

function normalizeRewrittenBullets(data: unknown): RewrittenBullet[] {
  const rawList = Array.isArray(data)
    ? data
    : data && typeof data === "object" && "bullets" in data && Array.isArray((data as { bullets: unknown }).bullets)
      ? (data as { bullets: unknown[] }).bullets
      : null;

  if (!rawList) {
    throw new Error("AI returned an unexpected bullet rewrite format.");
  }

  const bullets = rawList
    .filter((item): item is Record<string, unknown> =>
      Boolean(item && typeof item === "object"),
    )
    .map((item) => ({
      original: typeof item.original === "string" ? item.original.trim() : "",
      improved: typeof item.improved === "string" ? item.improved.trim() : "",
      reason: typeof item.reason === "string" ? item.reason.trim() : "",
      keywordsAdded: Array.isArray(item.keywordsAdded)
        ? item.keywordsAdded
            .filter((kw): kw is string => typeof kw === "string")
            .map((kw) => kw.trim())
            .filter(Boolean)
        : [],
    }))
    .filter((item) => item.original.length > 0 && item.improved.length > 0)
    .slice(0, 4);

  if (bullets.length === 0) {
    throw new Error("AI did not return any valid bullet rewrites.");
  }

  return bullets;
}

function buildBulletOptimizerPrompt({
  resumeText,
  jobTitle,
  companyName,
  jobDescription,
  missingKeywords,
}: OptimizeBulletsInput): string {
  const roleLabel = jobTitle.trim() || "Not specified";
  const companyLabel = companyName.trim() || "Not specified";
  const keywordsList =
    missingKeywords.length > 0
      ? missingKeywords.join(", ")
      : "None explicitly listed — infer high-value keywords from the job description.";

  return `You are an expert ATS optimizer and executive resume writer.
Inspect the candidate's resume below, identify the 4 weakest or most under-optimized bullet points or experience statements, and rewrite each one for maximum ATS compatibility and recruiter impact.

Return ONLY a valid JSON array of exactly 4 objects — no markdown, no code fences, no commentary before or after the JSON array.

Each object must match this exact schema:
[
  {
    "original": "<exact or closely quoted weak bullet/phrasing from the resume>",
    "improved": "<stronger action-verb + impact-focused rewrite that naturally incorporates relevant missing keywords>",
    "reason": "<1-2 sentence explanation of why this rewrite scores higher with ATS and recruiters>",
    "keywordsAdded": ["<keyword added in the rewrite>"]
  }
]

Strict truthfulness rules:
- NEVER fabricate companies, job titles, degrees, certifications, tools, or fake statistics that contradict the resume.
- Only incorporate missing keywords that plausibly and truthfully align with the work described in that bullet, or frame the work using standard industry terminology from the job description. If a metric is absent in the original bullet, focus on concrete scope/outcomes (or use a bracketed placeholder like [X%] only when helpful).
- Start every "improved" bullet with a strong past-tense or present-tense action verb.

Target Job Title: ${roleLabel}
Target Company: ${companyLabel}

Missing Keywords to Consider:
${keywordsList}

Target Job Description:
"""
${jobDescription.trim()}
"""

Candidate Resume Text:
"""
${resumeText.trim()}
"""`;
}

/**
 * Generates 4 targeted AI bullet-point rewrites ("Fix My Resume") tailored to
 * the target job description and missing ATS keywords.
 */
export async function optimizeResumeBullets(
  input: OptimizeBulletsInput,
): Promise<RewrittenBullet[]> {
  const puter = await getPuter();
  const prompt = buildBulletOptimizerPrompt(input);

  const response = await puter.ai.chat(prompt, {
    normalize: true,
  });

  const rawText = extractMessageText(response?.message);
  if (!rawText.trim()) {
    throw new Error("Puter AI returned an empty response.");
  }

  const parsed = parseJsonResponse(rawText);
  return normalizeRewrittenBullets(parsed);
}

function notifyHistoryUpdated(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(RESUME_HISTORY_UPDATED_EVENT));
  }
}

function parseKvValue<T>(raw: unknown): T | null {
  if (raw == null) return null;
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }
  return raw as T;
}

function normalizeIdList(raw: unknown): string[] {
  const parsed = parseKvValue<unknown>(raw);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter((item): item is string => typeof item === "string" && item.length > 0);
}

function isSavedResumeAnalysis(value: unknown): value is SavedResumeAnalysis {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === "string" &&
    typeof record.createdAt === "string" &&
    typeof record.fileName === "string" &&
    Boolean(record.analysis && typeof record.analysis === "object")
  );
}

/**
 * Returns the ordered list of saved analysis record IDs (newest-first).
 */
export async function getAnalysisRecordCount(): Promise<number> {
  const puter = await getPuter();
  const rawIds = await puter.kv.get<unknown>(RESUME_ANALYSIS_IDS_KEY);
  return normalizeIdList(rawIds).length;
}

/**
 * Saves an analysis record under `resume_analysis:<id>` and updates the
 * `resume_analysis_ids` index so records are ordered newest-first.
 */
export async function saveAnalysisRecord(
  record: SavedResumeAnalysis,
): Promise<SavedResumeAnalysis> {
  const puter = await getPuter();
  const key = `${RESUME_ANALYSIS_KEY_PREFIX}${record.id}`;

  await puter.kv.set(key, record);

  const rawIds = await puter.kv.get<unknown>(RESUME_ANALYSIS_IDS_KEY);
  const existingIds = normalizeIdList(rawIds);
  const nextIds = [record.id, ...existingIds.filter((id) => id !== record.id)];
  await puter.kv.set(RESUME_ANALYSIS_IDS_KEY, nextIds);

  notifyHistoryUpdated();
  return record;
}

/**
 * Loads all saved resume analysis records ordered newest-first.
 */
export async function getAllAnalysisRecords(): Promise<SavedResumeAnalysis[]> {
  const puter = await getPuter();
  const rawIds = await puter.kv.get<unknown>(RESUME_ANALYSIS_IDS_KEY);
  const ids = normalizeIdList(rawIds);

  if (ids.length === 0) {
    return [];
  }

  const rawRecords = await Promise.all(
    ids.map((id) => puter.kv.get<unknown>(`${RESUME_ANALYSIS_KEY_PREFIX}${id}`)),
  );

  const records: SavedResumeAnalysis[] = [];
  for (const raw of rawRecords) {
    const parsed = parseKvValue<unknown>(raw);
    if (isSavedResumeAnalysis(parsed)) {
      records.push(parsed);
    }
  }

  return records;
}

/**
 * Deletes a saved analysis record from `puter.kv`, updates `resume_analysis_ids`,
 * and cleans up any stored PDF/preview files in Puter FS.
 */
export async function deleteAnalysisRecord(id: string): Promise<void> {
  const puter = await getPuter();
  const key = `${RESUME_ANALYSIS_KEY_PREFIX}${id}`;

  const rawRecord = await puter.kv.get<unknown>(key);
  const record = parseKvValue<unknown>(rawRecord);

  await puter.kv.del(key);

  const rawIds = await puter.kv.get<unknown>(RESUME_ANALYSIS_IDS_KEY);
  const existingIds = normalizeIdList(rawIds);
  const nextIds = existingIds.filter((existingId) => existingId !== id);
  await puter.kv.set(RESUME_ANALYSIS_IDS_KEY, nextIds);

  if (isSavedResumeAnalysis(record)) {
    const pathsToDelete = [record.pdfPath, record.previewPath].filter(
      (path) => typeof path === "string" && path.trim().length > 0,
    );
    await Promise.allSettled(
      pathsToDelete.map((filePath) => puter.fs.delete(filePath)),
    );
  }

  notifyHistoryUpdated();
}

/**
 * Reads a file from Puter cloud storage as a Blob (e.g., for preview thumbnails).
 */
export async function readPuterFileBlob(filePath: string): Promise<Blob> {
  const puter = await getPuter();
  return puter.fs.read(filePath);
}

const COVER_LETTER_TONE_GUIDANCE: Record<CoverLetterTone, string> = {
  professional:
    "Polished, executive, clear, and structured. Confident and authoritative without clichés or exaggeration.",
  enthusiastic:
    "Warm, energetic, and genuinely excited about the company's mission and role, while remaining crisp and credible.",
  concise:
    "Punchy, high-signal, and brief (around 180-230 words across 3 short paragraphs), tailored for fast executive scanning.",
};

function buildCoverLetterPrompt({
  resumeText,
  jobTitle,
  companyName,
  jobDescription,
  tone = "professional",
}: GenerateCoverLetterInput): string {
  const roleLabel = jobTitle.trim() || "the open role";
  const companyLabel = companyName.trim() || "your team";
  const toneGuidance = COVER_LETTER_TONE_GUIDANCE[tone];

  return `You are an executive career coach and hiring strategist.
Draft a tailored, compelling cover letter for the candidate applying to ${roleLabel} at ${companyLabel}.

Tone: ${tone} (${toneGuidance})

Strict guidelines:
- Return ONLY clean plain text — no markdown syntax (#, **, *), no code fences, and no introductory or concluding commentary outside the letter itself.
- Ground every claim truthfully in the candidate's actual projects, achievements, and skills from the resume below. NEVER invent employers, titles, degrees, metrics, or experience.
- Directly connect 2-3 specific accomplishments or skills from the resume to the core needs in the target job description.
- Address the letter appropriately (e.g., "Dear Hiring Team at ${companyLabel}," or "Dear Hiring Manager,") and close with a clean sign-off using the candidate's name if clearly present in the resume (otherwise "[Your Name]").

Target Job Title: ${roleLabel}
Target Company: ${companyLabel}

Target Job Description:
"""
${jobDescription.trim()}
"""

Candidate Resume Text:
"""
${resumeText.trim()}
"""`;
}

/**
 * Generates a tailored, plain-text cover letter matching the candidate's actual
 * resume experience to the target role and company using `puter.ai.chat()`.
 */
export async function generateCoverLetter(
  input: GenerateCoverLetterInput,
): Promise<string> {
  const puter = await getPuter();
  const prompt = buildCoverLetterPrompt(input);

  const response = await puter.ai.chat(prompt, {
    normalize: true,
  });

  const rawText = extractMessageText(response?.message);
  const cleaned = stripMarkdownCodeFences(rawText).trim();

  if (!cleaned) {
    throw new Error("Puter AI returned an empty cover letter.");
  }

  return cleaned;
}

function normalizeQuestionCategory(raw: unknown): InterviewQuestionCategory {
  if (typeof raw !== "string") return "Technical";
  const lower = raw.trim().toLowerCase();
  if (lower.includes("behav")) return "Behavioral";
  if (lower.includes("gap") || lower.includes("role")) {
    return "Gap / Role-Specific";
  }
  return "Technical";
}

function normalizeQuestionDifficulty(raw: unknown): InterviewQuestionDifficulty {
  if (typeof raw === "string" && raw.trim().toLowerCase() === "hard") {
    return "Hard";
  }
  return "Medium";
}

function normalizeInterviewQuestions(data: unknown): InterviewQuestion[] {
  const rawList = Array.isArray(data)
    ? data
    : data &&
        typeof data === "object" &&
        "questions" in data &&
        Array.isArray((data as { questions: unknown }).questions)
      ? (data as { questions: unknown[] }).questions
      : null;

  if (!rawList) {
    throw new Error("AI returned an unexpected interview questions format.");
  }

  const questions = rawList
    .filter((item): item is Record<string, unknown> =>
      Boolean(item && typeof item === "object"),
    )
    .map((item, index) => {
      const talkingPoints = Array.isArray(item.talkingPoints)
        ? item.talkingPoints
            .filter((pt): pt is string => typeof pt === "string")
            .map((pt) => pt.trim())
            .filter(Boolean)
            .slice(0, 3)
        : [];

      const rawId = typeof item.id === "string" ? item.id.trim() : "";

      return {
        id: rawId || `iq-${index + 1}`,
        category: normalizeQuestionCategory(item.category),
        difficulty: normalizeQuestionDifficulty(item.difficulty),
        question:
          typeof item.question === "string" ? item.question.trim() : "",
        whyTheyAsk:
          typeof item.whyTheyAsk === "string" ? item.whyTheyAsk.trim() : "",
        talkingPoints,
      };
    })
    .filter((item) => item.question.length > 0)
    .slice(0, 6);

  if (questions.length === 0) {
    throw new Error("AI did not return any valid interview questions.");
  }

  return questions;
}

function buildInterviewQuestionsPrompt({
  resumeText,
  jobTitle,
  companyName,
  jobDescription,
  missingKeywords,
}: GenerateInterviewQuestionsInput): string {
  const roleLabel = jobTitle.trim() || "Target Role";
  const companyLabel = companyName.trim() || "the target company";
  const keywordsList =
    missingKeywords.length > 0
      ? missingKeywords.join(", ")
      : "None explicitly listed — focus on key requirements from the job description.";

  return `You are a senior hiring manager and technical interviewer preparing targeted mock interview questions for a candidate.
Generate exactly 6 tailored interview questions grounded in the candidate's actual resume projects/experience and the target role's job description:
- 2 questions in category "Technical"
- 2 questions in category "Behavioral"
- 2 questions in category "Gap / Role-Specific" (probing missing keywords or role-specific requirements)

Return ONLY a valid JSON array of 6 objects — no markdown, no code fences, no commentary before or after the JSON array.

Each object must match this exact schema:
[
  {
    "id": "<unique short id like q-1>",
    "category": "Technical" | "Behavioral" | "Gap / Role-Specific",
    "difficulty": "Medium" | "Hard",
    "question": "<specific interview question referencing the candidate's projects/background and job requirements>",
    "whyTheyAsk": "<1-2 sentences explaining what the interviewer is evaluating or which skill gap it probes>",
    "talkingPoints": [
      "<concise bullet 1 grounding the answer in the candidate's real resume experience>",
      "<concise bullet 2 highlighting technical depth, tradeoffs, or collaboration>",
      "<concise bullet 3 tying the outcome back to the target role>"
    ]
  }
]

Truthfulness rules:
- Base talkingPoints strictly on the candidate's real projects, roles, and skills present in the resume below (for Gap / Role-Specific questions, explain how to bridge from adjacent experience in their resume honestly without inventing unperformed work).
- Provide exactly 3 concise talkingPoints per question.

Target Job Title: ${roleLabel}
Target Company: ${companyLabel}

Missing / Gap Keywords to Probe:
${keywordsList}

Target Job Description:
"""
${jobDescription.trim()}
"""

Candidate Resume Text:
"""
${resumeText.trim()}
"""`;
}

/**
 * Generates 6 tailored mock interview questions (2 Technical, 2 Behavioral,
 * 2 Gap / Role-Specific) with evaluation context and resume-grounded talking points.
 */
export async function generateInterviewQuestions(
  input: GenerateInterviewQuestionsInput,
): Promise<InterviewQuestion[]> {
  const puter = await getPuter();
  const prompt = buildInterviewQuestionsPrompt(input);

  const response = await puter.ai.chat(prompt, {
    normalize: true,
  });

  const rawText = extractMessageText(response?.message);
  if (!rawText.trim()) {
    throw new Error("Puter AI returned an empty interview prep response.");
  }

  const parsed = parseJsonResponse(rawText);
  return normalizeInterviewQuestions(parsed);
}
