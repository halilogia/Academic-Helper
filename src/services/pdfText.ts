import { referenceSectionStart } from './referenceParser';

/**
 * Pulls the text out of a PDF, in the browser only.
 *
 * pdf.js is imported dynamically so that it never lands in the main bundle and
 * never runs under jsdom in the unit tests. The module is large, and a document
 * only needs it when the user actually asks for a scan.
 */

export interface ExtractedPdf {
    /** The whole text, page by page, in reading order. */
    text: string;
    pageCount: number;
    /** Character offset where the reference section begins, or -1. */
    referenceStart: number;
    /** The reference section on its own, which is what the parser wants. */
    references: string;
}

type PdfDocument = { numPages: number; getPage: (n: number) => Promise<PdfPage> };
type PdfPage = { getTextContent: () => Promise<{ items: { str?: string; hasEOL?: boolean }[] }> };
type LoadingTask = { promise: Promise<PdfDocument> };

let workerReady: Promise<unknown> | null = null;

const loadPdfJs = async (): Promise<{ getDocument: (src: { data: ArrayBuffer }) => LoadingTask }> => {
    const pdfjs = (await import('pdfjs-dist')) as unknown as {
        getDocument: (src: { data: ArrayBuffer }) => LoadingTask;
        GlobalWorkerOptions: { workerSrc: string };
    };
    if (!workerReady) {
        pdfjs.GlobalWorkerOptions.workerSrc = new URL(
            'pdfjs-dist/build/pdf.worker.min.mjs',
            import.meta.url,
        ).toString();
        workerReady = Promise.resolve();
    }
    return pdfjs;
};

/** Joins the text items of a page, restoring the line breaks pdf.js reports. */
const pageText = async (page: PdfPage): Promise<string> => {
    const { items } = await page.getTextContent();
    return items
        .map((item) => (item.str ?? '') + (item.hasEOL ? '\n' : ' '))
        .join('')
        .replace(/[ \t]{2,}/g, ' ')
        .replace(/ ?\n ?/g, '\n')
        .trim();
};

export const extractPdfText = async (file: File, maxPages = 40): Promise<ExtractedPdf> => {
    const { getDocument } = await loadPdfJs();
    const data = await file.arrayBuffer();
    const document = await getDocument({ data }).promise;

    const pages: string[] = [];
    const total = Math.min(document.numPages, maxPages);
    for (let page = 1; page <= total; page += 1) {
        pages.push(await pageText(await document.getPage(page)));
    }

    const text = pages.join('\n\n');
    const referenceStart = referenceSectionStart(text);
    // Reference lists live at the end, so only look there — a "2021" in the
    // body text must not be mistaken for the start of the list.
    const from = referenceStart >= 0 ? referenceStart : Math.max(0, text.length - 8000);

    return {
        text,
        pageCount: document.numPages,
        referenceStart,
        references: text.slice(from),
    };
};
