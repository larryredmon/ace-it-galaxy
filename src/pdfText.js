// Read the text out of a PDF in the browser (no upload, no server limits).
// The PDF library only downloads when someone actually picks a PDF.

let libPromise = null;
async function loadPdfjs() {
  if (!libPromise) {
    libPromise = Promise.all([
      import("pdfjs-dist/legacy/build/pdf.min.mjs"),
      import("pdfjs-dist/legacy/build/pdf.worker.min.mjs?url"),
    ]).then(([lib, worker]) => {
      lib.GlobalWorkerOptions.workerSrc = worker.default;
      return lib;
    });
  }
  return libPromise;
}

export function isPdfFile(file) {
  return !!file && (file.type === "application/pdf" || /\.pdf$/i.test(file.name || ""));
}

/**
 * Extract text from a PDF File.
 * Returns { text, pages, readPages, truncated }.
 * Throws an Error with a student-friendly message if the PDF can't be read.
 */
export async function pdfToText(file, { maxPages = 80, maxChars = 60000, onProgress } = {}) {
  let pdf;
  try {
    const lib = await loadPdfjs();
    const data = new Uint8Array(await file.arrayBuffer());
    pdf = await lib.getDocument({ data }).promise;
  } catch (e) {
    if (e && e.name === "PasswordException") throw new Error("This PDF is password-protected. Remove the password and try again.");
    throw new Error("Couldn't open this PDF. Try another file, or copy and paste the text instead.");
  }
  const pages = pdf.numPages;
  const readPages = Math.min(pages, maxPages);
  let text = "";
  for (let i = 1; i <= readPages; i++) {
    if (onProgress) onProgress(i, readPages);
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    let line = "";
    for (const item of content.items) {
      line += item.str;
      if (item.hasEOL) { text += line.trimEnd() + "\n"; line = ""; } else if (item.str && !item.str.endsWith(" ")) line += " ";
    }
    if (line.trim()) text += line.trimEnd() + "\n";
    text += "\n";
    if (text.length > maxChars) break;
  }
  text = text.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  const truncated = readPages < pages || text.length > maxChars;
  if (text.length > maxChars) text = text.slice(0, maxChars);
  if (text.replace(/\s/g, "").length < 20) {
    throw new Error("This PDF looks like scanned pictures, so there's no text to read. Take photos or screenshots of the pages and add them as images instead.");
  }
  return { text, pages, readPages, truncated };
}
