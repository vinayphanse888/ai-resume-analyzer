import {
  useCallback,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";
import type { FSItem } from "@heyputer/puter.js";
import {
  AlertCircle,
  CheckCircle2,
  CloudUpload,
  FileText,
  Loader2,
  Trash2,
  Upload,
} from "lucide-react";
import { parseResumePdf, type ParsedResumePdf } from "~/lib/pdf";
import { uploadResumeAssets } from "~/lib/puter";

export interface UploadedResumeData {
  file: File;
  fileName: string;
  fileSize: number;
  pageCount: number;
  resumeText: string;
  previewDataUrl: string;
  pdfItem: FSItem;
  previewItem: FSItem;
}

interface ResumeUploaderProps {
  uploadedResume: UploadedResumeData | null;
  onResumeReady: (data: UploadedResumeData) => void;
  onResumeClear: () => void;
  onProcessingChange?: (isProcessing: boolean) => void;
}

type UploadStage = "idle" | "parsing" | "uploading" | "done" | "error";

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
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
  return "Failed to process or upload the PDF resume. Please try again.";
}

function isPdfFile(file: File): boolean {
  return (
    file.type === "application/pdf" ||
    file.name.toLowerCase().endsWith(".pdf")
  );
}

export function ResumeUploader({
  uploadedResume,
  onResumeReady,
  onResumeClear,
  onProcessingChange,
}: ResumeUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [stage, setStage] = useState<UploadStage>(
    uploadedResume ? "done" : "idle",
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingUpload, setPendingUpload] = useState<{
    file: File;
    parsed: ParsedResumePdf;
  } | null>(null);

  const setProcessing = useCallback(
    (value: boolean) => {
      onProcessingChange?.(value);
    },
    [onProcessingChange],
  );

  const runUpload = useCallback(
    async (file: File, parsed: ParsedResumePdf) => {
      setStage("uploading");
      setErrorMessage(null);

      try {
        const { pdfItem, previewItem } = await uploadResumeAssets(
          file,
          parsed.previewFile,
        );

        setPendingUpload(null);
        setStage("done");
        onResumeReady({
          file,
          fileName: file.name,
          fileSize: file.size,
          pageCount: parsed.pageCount,
          resumeText: parsed.resumeText,
          previewDataUrl: parsed.previewDataUrl,
          pdfItem,
          previewItem,
        });
      } catch (err) {
        setPendingUpload({ file, parsed });
        setStage("error");
        setErrorMessage(formatError(err));
      } finally {
        setProcessing(false);
      }
    },
    [onResumeReady, setProcessing],
  );

  const processFile = useCallback(
    async (file: File) => {
      if (!isPdfFile(file)) {
        setStage("error");
        setErrorMessage("Please select a valid .pdf resume file.");
        return;
      }

      if (file.size === 0) {
        setStage("error");
        setErrorMessage("The selected PDF file is empty.");
        return;
      }

      onResumeClear();
      setPendingUpload(null);
      setErrorMessage(null);
      setStage("parsing");
      setProcessing(true);

      let parsed: ParsedResumePdf;
      try {
        parsed = await parseResumePdf(file);
        if (!parsed.resumeText) {
          throw new Error(
            "No selectable text was found in this PDF. Please upload a text-based PDF resume.",
          );
        }
      } catch (err) {
        setStage("error");
        setErrorMessage(formatError(err));
        setProcessing(false);
        return;
      }

      await runUpload(file, parsed);
    },
    [onResumeClear, runUpload, setProcessing],
  );

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) {
      void processFile(file);
    }
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isDragging) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);

    if (stage === "parsing" || stage === "uploading") {
      return;
    }

    const file = event.dataTransfer.files?.[0];
    if (file) {
      void processFile(file);
    }
  };

  const handleClear = () => {
    setPendingUpload(null);
    setErrorMessage(null);
    setStage("idle");
    onResumeClear();
  };

  const handleRetryUpload = () => {
    if (!pendingUpload) return;
    setProcessing(true);
    void runUpload(pendingUpload.file, pendingUpload.parsed);
  };

  const isBusy = stage === "parsing" || stage === "uploading";
  const previewSrc =
    uploadedResume?.previewDataUrl ?? pendingUpload?.parsed.previewDataUrl;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900/60">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Upload className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Resume Document
          </h2>
        </div>

        {(uploadedResume || pendingUpload) && !isBusy && (
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-rose-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Remove</span>
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept=".pdf,application/pdf"
        onChange={handleFileChange}
        className="sr-only"
        aria-label="Upload PDF resume"
      />

      {uploadedResume && !isBusy ? (
        <div className="space-y-4">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100/70 dark:border-slate-800 dark:bg-slate-950/70">
            <img
              src={uploadedResume.previewDataUrl}
              alt={`Preview of ${uploadedResume.fileName}`}
              className="max-h-72 w-full object-contain object-top bg-white"
            />
          </div>

          <div className="flex items-start justify-between gap-3 rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-3.5 dark:border-emerald-900/60 dark:bg-emerald-950/30">
            <div className="flex min-w-0 items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                  {uploadedResume.fileName}
                </p>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                  {formatFileSize(uploadedResume.fileSize)} &bull;{" "}
                  {uploadedResume.pageCount}{" "}
                  {uploadedResume.pageCount === 1 ? "page" : "pages"} &bull;
                  Saved to{" "}
                  <span className="font-mono text-[11px]">/resumes</span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="shrink-0 cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Replace
            </button>
          </div>
        </div>
      ) : (
        <div
          role="button"
          tabIndex={0}
          onClick={() => {
            if (!isBusy) inputRef.current?.click();
          }}
          onKeyDown={(event) => {
            if (!isBusy && (event.key === "Enter" || event.key === " ")) {
              event.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition ${
            isBusy
              ? "cursor-wait border-indigo-300 bg-indigo-50/40 dark:border-indigo-800 dark:bg-indigo-950/20"
              : isDragging
                ? "cursor-copy border-indigo-500 bg-indigo-50/70 dark:border-indigo-400 dark:bg-indigo-950/40"
                : "cursor-pointer border-slate-300 bg-slate-50/70 hover:border-indigo-400 hover:bg-slate-100/70 dark:border-slate-700 dark:bg-slate-950/50 dark:hover:border-indigo-500/70 dark:hover:bg-slate-900/80"
          }`}
        >
          {isBusy ? (
            <>
              {previewSrc ? (
                <img
                  src={previewSrc}
                  alt="Generating preview"
                  className="mb-4 max-h-36 rounded-lg border border-slate-200 object-contain shadow-xs dark:border-slate-800"
                />
              ) : (
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400">
                  <Loader2 className="h-5 w-5 animate-spin" />
                </div>
              )}
              <p className="mt-2 flex items-center gap-2 text-sm font-medium text-slate-900 dark:text-white">
                <Loader2 className="h-4 w-4 animate-spin text-indigo-600 dark:text-indigo-400" />
                {stage === "parsing"
                  ? "Parsing PDF & rendering preview..."
                  : "Uploading PDF & preview to Puter (/resumes)..."}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Please wait while we prepare your resume
              </p>
            </>
          ) : (
            <>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                {isDragging ? (
                  <CloudUpload className="h-6 w-6" />
                ) : (
                  <FileText className="h-6 w-6" />
                )}
              </div>
              <p className="mt-3 text-sm font-medium text-slate-800 dark:text-slate-200">
                {isDragging
                  ? "Drop your PDF resume here"
                  : "Drag & drop your resume PDF, or click to browse"}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                PDF files only &bull; Extracts text &amp; saves preview to{" "}
                <span className="font-mono text-[11px]">/resumes</span>
              </p>
            </>
          )}
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="flex-1 space-y-2">
            <p className="font-medium">{errorMessage}</p>
            {pendingUpload && (
              <button
                type="button"
                onClick={handleRetryUpload}
                className="cursor-pointer rounded-md bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-rose-500"
              >
                Retry Cloud Upload
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
