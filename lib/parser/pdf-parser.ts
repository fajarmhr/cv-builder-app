async function getPdfjsLib() {
  const pdfjsLib = await import("pdfjs-dist/legacy/build/pdf.mjs");
  if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
    // Run without a separate worker (serverless-friendly).
    pdfjsLib.GlobalWorkerOptions.workerSrc = "";
  }
  return pdfjsLib;
}

const MAX_PDF_PAGES = 100;
const MAX_TEXT_LENGTH = 200_000;

/** Extract embedded text from a text-based PDF. */
export async function extractTextFromPdf(buffer: Buffer): Promise<string> {
  if (!buffer.subarray(0, 1024).includes("%PDF-")) throw new Error("Invalid PDF header");

  const pdfjsLib = await getPdfjsLib();
  const data = new Uint8Array(buffer);
  const task = pdfjsLib.getDocument({ data, isEvalSupported: false, enableXfa: false });

  try {
    const doc = await task.promise;
    if (doc.numPages > MAX_PDF_PAGES) throw new Error("PDF has too many pages");

    const textParts: string[] = [];
    let length = 0;
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const reader = page.streamTextContent().getReader();
      const items: string[] = [];
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          for (const item of value.items) {
            const text = "str" in item ? item.str : "";
            length += text.length + 1;
            if (length > MAX_TEXT_LENGTH) throw new Error("PDF has too much text");
            items.push(text);
          }
        }
      } finally {
        await reader.cancel().catch(() => undefined);
        reader.releaseLock();
        page.cleanup();
      }
      const pageText = items.join(" ");
      if (pageText.trim()) textParts.push(pageText);
    }

    return textParts.join("\n");
  } finally {
    await task.destroy();
  }
}
