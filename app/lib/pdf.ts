import { installMapUpsertPolyfills } from "./mapUpsertPolyfill";

installMapUpsertPolyfills();

export interface ParsedResumePdf {
  /** All extracted text across every page of the PDF. */
  resumeText: string;
  /** Total page count of the PDF document. */
  pageCount: number;
  /** PNG Blob rendered from page 1 for uploading to Puter cloud storage. */
  previewBlob: Blob;
  /** PNG File wrapper for the page 1 thumbnail upload. */
  previewFile: File;
  /** PNG DataURL for immediate visual thumbnail rendering in the UI. */
  previewDataUrl: string;
}

type PdfJsModule = typeof import("pdfjs-dist");

let pdfJsPromise: Promise<PdfJsModule> | null = null;

async function getPdfJs(): Promise<PdfJsModule> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    throw new Error("PDF parsing can only run in the browser.");
  }

  installMapUpsertPolyfills();

  if (!pdfJsPromise) {
    pdfJsPromise = (async () => {
      const [pdfjsLib, workerModule] = await Promise.all([
        import("pdfjs-dist"),
        import("./pdf.worker.ts?worker&url"),
      ]);
      pdfjsLib.GlobalWorkerOptions.workerSrc = workerModule.default;
      return pdfjsLib;
    })();
  }

  return pdfJsPromise;
}

function buildPreviewFileName(originalName: string): string {
  const baseName = originalName.replace(/\.pdf$/i, "").trim() || "resume";
  const sanitized = baseName.replace(/[^a-zA-Z0-9_-]+/g, "-");
  return `${sanitized}-preview.png`;
}

function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("Failed to encode PDF preview image as PNG."));
        return;
      }
      resolve(blob);
    }, "image/png");
  });
}

/**
 * Parses an uploaded PDF resume entirely on the client:
 * 1. Renders page 1 onto an HTML `<canvas>` and converts it to a PNG Blob/DataURL.
 * 2. Extracts clean text across every page into `resumeText`.
 */
export async function parseResumePdf(file: File): Promise<ParsedResumePdf> {
  const pdfjsLib = await getPdfJs();
  const arrayBuffer = await file.arrayBuffer();

  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(arrayBuffer),
  });

  const pdf = await loadingTask.promise;

  try {
    const pageCount = pdf.numPages;
    if (pageCount < 1) {
      throw new Error("The uploaded PDF contains no pages.");
    }

    // 1. Render page 1 to a canvas for the visual thumbnail preview
    const firstPage = await pdf.getPage(1);
    let previewBlob: Blob;
    let previewDataUrl: string;

    try {
      const baseViewport = firstPage.getViewport({ scale: 1 });
      const targetWidth = 800;
      const scale = Math.min(2, Math.max(1, targetWidth / baseViewport.width));
      const viewport = firstPage.getViewport({ scale });

      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);

      await firstPage.render({
        canvas,
        viewport,
      }).promise;

      previewDataUrl = canvas.toDataURL("image/png");
      previewBlob = await canvasToPngBlob(canvas);
    } finally {
      firstPage.cleanup();
    }

    // 2. Extract text across all pages
    const pageTexts: string[] = [];

    for (let pageNumber = 1; pageNumber <= pageCount; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      try {
        const textContent = await page.getTextContent();
        let pageBuffer = "";

        for (const item of textContent.items) {
          if (!("str" in item)) continue;
          const text = item.str;
          if (text) {
            pageBuffer +=
              pageBuffer.length > 0 &&
              !pageBuffer.endsWith("\n") &&
              !pageBuffer.endsWith(" ")
                ? ` ${text}`
                : text;
          }
          if (item.hasEOL) {
            pageBuffer += "\n";
          }
        }

        const cleanedPage = pageBuffer
          .replace(/[ \t]+\n/g, "\n")
          .replace(/\n{3,}/g, "\n\n")
          .trim();

        if (cleanedPage) {
          pageTexts.push(cleanedPage);
        }
      } finally {
        page.cleanup();
      }
    }

    const resumeText = pageTexts.join("\n\n").trim();
    const previewFile = new File(
      [previewBlob],
      buildPreviewFileName(file.name),
      { type: "image/png" },
    );

    return {
      resumeText,
      pageCount,
      previewBlob,
      previewFile,
      previewDataUrl,
    };
  } finally {
    await pdf.cleanup();
    await loadingTask.destroy();
  }
}
