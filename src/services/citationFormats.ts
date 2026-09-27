import { CitationRecord, CitationStyle, Language } from '../types';
import { formatArticle, formatBook } from './citationEntries';

/**
 * Public entry point of the citation module: the style registry, the numbered
 * styles, the shared `citeKey`, the BibTeX / RIS exporters and the HTML helpers
 * used to preview a formatted citation.
 *
 * The per-style renderers live in `citationEntries.ts` and the author-name
 * rules in `citationAuthors.ts`.
 */

/**
 * Styles whose reference list is numbered, so a list position is rendered as
 * `[n]`. See `formatCitation`.
 */
export const NUMBERED_STYLES: CitationStyle[] = ['ieee', 'gb7714'];
export const isNumberedStyle = (style: CitationStyle): boolean => NUMBERED_STYLES.includes(style);

/**
 * Renders a record in the requested style.
 *
 * `index` is only meaningful for the numbered reference styles (see
 * `NUMBERED_STYLES`): when a list position is supplied the output is prefixed
 * with `[n]`.
 */
export const formatCitation = (
  r: CitationRecord,
  style: CitationStyle,
  lang: Language,
  index?: number,
): string => {
  const body = r.kind === "book" ? formatBook(r, style, lang) : formatArticle(r, style, lang);
  return isNumberedStyle(style) && typeof index === "number" ? `[${index}] ${body}` : body;
};

export const CITATION_STYLES: { id: CitationStyle; label: string }[] = [
  { id: "apa7", label: "APA 7" },
  { id: "mla9", label: "MLA 9" },
  { id: "chicago17", label: "Chicago 17" },
  { id: "ieee", label: "IEEE" },
  { id: "harvard", label: "Harvard" },
  { id: "turabian", label: "Turabian" },
  { id: "gb7714", label: "GB/T 7714" },
];

/** Builds a LaTeX-ready `.bib` file with unique citation keys. */
export const referencesBib = (records: CitationRecord[]): string => serializeAll(records, "bibtex");

// --- Export -----------------------------------------------------------------

/** Words that carry no information at the start of a title. */
const TITLE_STOP_WORDS = new Set(["a", "an", "the", "on", "of", "in", "for", "and", "to", "is", "are"]);

/**
 * The citation key shared by BibTeX/RIS export and the LaTeX export, so a
 * `\cite{ylmaz2021study}` in the document resolves to the same entry.
 */
export const citeKey = (r: CitationRecord): string => {
  const base = (r.authors[0]?.family || "anon").toLowerCase().replace(/[^a-z]/g, "") || "anon";
  const year = (r.year || "nd").replace(/[^0-9]/g, "");
  const word =
    r.title
      .split(/\s+/)
      .map((token) => token.replace(/[^a-z0-9]/gi, "").toLowerCase())
      .find((token) => token && !TITLE_STOP_WORDS.has(token)) ?? "work";
  return `${base}${year}${word}`;
};

/** Make a list of keys unique by appending a counter to the repeats. */
export const citeKeys = (records: CitationRecord[]): string[] => {
  const used = new Map<string, number>();
  return records.map((record) => {
    const key = citeKey(record);
    const seen = used.get(key) ?? 0;
    used.set(key, seen + 1);
    return seen === 0 ? key : `${key}${seen + 1}`;
  });
};

const bibtexEscape = (s: string) => s.replace(/[{}]/g, "").replace(/&/g, "\\&");

export const toBibTeX = (r: CitationRecord, key = citeKey(r)): string => {
  const fields: [string, string][] = [
    ["author", r.authors.map((a) => `${a.family}, ${a.given ?? ""}`.trim()).join(" and ")],
    ["title", bibtexEscape(r.shortTitle && r.shortTitle !== r.title ? `${r.shortTitle}: ${r.title}` : r.title)],
    ["year", r.year ?? ""],
  ];

  // BibLaTeX / CSL fields: kept alongside the classic ones so a round trip
  // does not lose them.
  if (r.date) fields.push(["date", r.date]);
  if (r.eventDate) fields.push(["eventdate", r.eventDate]);
  if (r.urlDate) fields.push(["urldate", r.urlDate]);
  if (r.language) fields.push(["langid", r.language]);

  if (r.kind === "book") {
    if (r.publisher) fields.push(["publisher", bibtexEscape(r.publisher)]);
    if (r.isbn) fields.push(["isbn", r.isbn]);
  } else {
    if (r.container) fields.push(["journal", bibtexEscape(r.container)]);
    if (r.volume) fields.push(["volume", r.volume]);
    if (r.issue) fields.push(["number", r.issue]);
    if (r.pages) fields.push(["pages", r.pages.replace(/-+/g, "--")]);
  }
  if (r.doi) fields.push(["doi", r.doi]);
  else if (r.url) fields.push(["url", r.url]);

  const body = fields
    .filter(([, v]) => v !== "")
    .map(([k, v]) => `  ${k} = {${v}}`)
    .join(",\n");

  return `@${r.kind === "book" ? "book" : "article"}{${key},\n${body}\n}`;
};

export const toRis = (r: CitationRecord): string => {
  const lines: string[] = [`TY  - ${r.kind === "book" ? "BOOK" : "JOUR"}`];
  r.authors.forEach((a) => lines.push(`AU  - ${a.family}, ${a.given ?? ""}`.trimEnd()));
  lines.push(`TI  - ${r.title}`);
  if (r.kind === "book") {
    if (r.publisher) lines.push(`PB  - ${r.publisher}`);
  } else {
    if (r.container) lines.push(`JO  - ${r.container}`);
    if (r.volume) lines.push(`VL  - ${r.volume}`);
    if (r.issue) lines.push(`IS  - ${r.issue}`);
    if (r.pages) {
      const [start, end] = r.pages.split("-");
      lines.push(`SP  - ${start.trim()}`);
      if (end) lines.push(`EP  - ${end.trim()}`);
    }
  }
  if (r.year) lines.push(`PY  - ${r.year}`);
  if (r.isbn) lines.push(`SN  - ${r.isbn}`);
  if (r.doi) lines.push(`DO  - ${r.doi}`);
  if (r.url) lines.push(`UR  - ${r.url}`);
  lines.push("ER  - ");
  return `${lines.join("\n")}\n`;
};

export const EXPORT_FORMATS = ["bibtex", "ris"] as const;
export type ExportFormat = (typeof EXPORT_FORMATS)[number];

export const serializeExport = (r: CitationRecord, format: ExportFormat): string =>
  format === "ris" ? toRis(r) : toBibTeX(r);

/** Every record in one file, entries separated by a blank line. */
export const serializeAll = (records: CitationRecord[], format: ExportFormat): string => {
  if (format === "ris") return records.map((r) => toRis(r)).join("\n");
  const keys = citeKeys(records);
  return records.map((record, index) => toBibTeX(record, keys[index])).join("\n");
};

export const exportFileName = (r: CitationRecord, format: ExportFormat): string =>
  `${citeKey(r)}.${format}`;

export const bulkExportFileName = (format: ExportFormat): string => `bibliography.${format}`;

/** `*italic*` markup -> safe HTML for preview rendering. */
export const citationToHtml = (citation: string): string =>
  citation
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/[“”]/g, (c) => (c === "“" ? "&ldquo;" : "&rdquo;"))
    .replace(/\*(.+?)\*/g, "<i>$1</i>");

/** Strips `*` markup, for plain-text clipboard / export. */
export const citationToPlainText = (citation: string): string => citation.replace(/\*/g, "");
