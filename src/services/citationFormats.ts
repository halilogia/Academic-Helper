import { CitationRecord, CitationStyle, Language, CitationAuthor } from "../types";

/**
 * Bibliography formatters (APA 7, MLA 9, Chicago 17) plus BibTeX / RIS export.
 *
 * Rendered output uses a tiny markdown subset: `*text*` means italic.
 * The UI converts that to <i> before rendering.
 */

const NO_DATE: Record<Language, string> = { en: "n.d.", tr: "t.y." };
const NO_AUTHOR: Record<Language, string> = { en: "No Author", tr: "Yazar Yok" };

const pp = (pages: string) => pages.replace(/-+/g, "–");
const ensureDot = (s: string) => (s.endsWith(".") ? s : `${s}.`);
const tidy = (s: string) => s.replace(/\s+/g, " ").trim();

/** APA 7: Family, G. G. — list up to 20 authors, then "… Last". */
const apaAuthors = (authors: CitationAuthor[]): string => {
  const render = (a: CitationAuthor) => {
    const initials = (a.given || "")
      .split(/[\s-]+/)
      .filter(Boolean)
      .map((p) => `${p.charAt(0).toUpperCase()}.`)
      .join(" ");
    return initials ? `${a.family}, ${initials}` : a.family;
  };

  if (authors.length > 20) {
    const first19 = authors.slice(0, 19).map(render).join(", ");
    return `${first19}, . . . ${render(authors[authors.length - 1])}`;
  }

  if (authors.length === 1) return render(authors[0]);
  if (authors.length === 2) return `${render(authors[0])}, & ${render(authors[1])}`;

  const head = authors.slice(0, -1).map(render).join(", ");
  return `${head}, & ${render(authors[authors.length - 1])}`;
};

/** Chicago: first author inverted, rest in natural order. */
const chicagoAuthors = (authors: CitationAuthor[]): string => {
  if (authors.length === 0) return "";
  const [first, ...rest] = authors;
  const lead = [first.family, first.given].filter(Boolean).join(", ");
  const tail = rest.map((a) => [a.given, a.family].filter(Boolean).join(" ")).join(", ");
  return tail ? `${lead}, and ${tail}` : lead;
};

/** MLA: first author inverted, 3+ authors collapse to "et al." */
const mlaAuthors = (authors: CitationAuthor[]): string => {
  if (authors.length === 0) return "";
  if (authors.length === 1) return [authors[0].family, authors[0].given].filter(Boolean).join(", ");
  if (authors.length === 2) {
    return `${authors[0].family}, ${authors[0].given ?? ""}, and ${authors[1].family}`.trim();
  }
  return `${authors[0].family}, ${authors[0].given ?? ""}, et al`.trim();
};

/**
 * IEEE: initials precede the family name and are written without spaces
 * ("A. Yilmaz"); hyphenated given names keep the hyphen ("J.-P. Dupont").
 * More than two authors collapse to "et al.".
 */
const ieeeAuthors = (authors: CitationAuthor[]): string => {
  if (authors.length === 0) return "";
  const initials = (a: CitationAuthor) =>
    (a.given || "")
      .split(/\s+/)
      .filter(Boolean)
      .map((token) => token.split("-").map((part) => `${part.charAt(0).toUpperCase()}.`).join("-"))
      .join(" ");
  const one = (a: CitationAuthor) => (initials(a) ? `${initials(a)} ${a.family}` : a.family);
  if (authors.length === 1) return one(authors[0]);
  if (authors.length === 2) return `${one(authors[0])} and ${one(authors[1])}`;
  return `${one(authors[0])} et al.`;
};

/** DOI link preferred, otherwise the record URL. */
const doiOrUrl = (r: CitationRecord) => (r.doi ? `https://doi.org/${r.doi}` : r.url || "");

const formatArticle = (r: CitationRecord, style: CitationStyle, lang: Language): string => {
  const year = r.year || NO_DATE[lang];
  const link = doiOrUrl(r);

  if (style === "mla9") {
    const vol = r.volume ? `, vol. ${r.volume}` : "";
    const no = r.issue ? `, no. ${r.issue}` : "";
    const pages = r.pages ? `, pp. ${pp(r.pages)}` : "";
    const date = r.year ? `, ${r.year}` : "";
    return tidy(
      [
        `${mlaAuthors(r.authors)}.`,
        `*${ensureDot(r.title)}*`,
        r.container ? `*${r.container}*` : "",
        `${vol}${no}${date}${pages}.`,
        link,
      ]
        .filter(Boolean)
        .join(" "),
    );
  }

  if (style === "ieee") {
    // IEEE orders the tail as vol. / no. / pp. / year, with the journal in italics.
    const details = [
      r.volume ? `vol. ${r.volume}` : "",
      r.issue ? `no. ${r.issue}` : "",
      r.pages ? `pp. ${pp(r.pages)}` : "",
    ]
      .filter(Boolean)
      .join(", ");
    const hasDetails = Boolean(details || r.year);
    const tail = r.year
      ? `${details ? `${details}, ` : ""}${r.year}.`
      : details
        ? `${details}.`
        : r.container
          ? ensureDot(r.container)
          : "";
    return tidy(
      [
        `${ieeeAuthors(r.authors)},`,
        `“${r.title},”`,
        r.container ? (hasDetails ? `*${r.container}*,` : `*${ensureDot(r.container)}*`) : "",
        tail,
        link,
      ]
        .filter(Boolean)
        .join(" "),
    );
  }

  if (style === "chicago17") {
    const vol = r.volume ? ` ${r.volume}` : "";
    const no = r.issue ? `, no. ${r.issue}` : "";
    const pages = r.pages ? `: ${pp(r.pages)}` : "";
    return tidy(
      [
        `${chicagoAuthors(r.authors)}.`,
        `“${r.title}.”`,
        r.container ? `*${r.container}*` : "",
        `${vol}${no} (${year})${pages}.`,
        link,
      ]
        .filter(Boolean)
        .join(" "),
    );
  }

  // APA 7
  const authors = r.authors.length ? apaAuthors(r.authors) : NO_AUTHOR[lang];
  const volIssue = r.volume
    ? `*${r.volume}*${r.issue ? `(${r.issue})` : ""}`
    : r.issue || "";
  const tail = [volIssue, r.pages ? (lang === "tr" ? `s. ${pp(r.pages)}.` : `pp. ${pp(r.pages)}.`) : ""]
    .filter(Boolean)
    .join(", ");
  return tidy(
    [
      `${authors} (${year}). ${r.title}.`,
      r.container ? `*${r.container}*${tail ? "," : "."}` : "",
      tail,
      doiOrUrl(r),
    ]
      .filter(Boolean)
      .join(" "),
  );
};

const formatBook = (r: CitationRecord, style: CitationStyle, lang: Language): string => {
  const year = r.year || NO_DATE[lang];
  const isbn = r.isbn ? `ISBN ${r.isbn}.` : "";

  if (style === "mla9") {
    return tidy(
      [
        `${mlaAuthors(r.authors)}.`,
        `*${ensureDot(r.title)}*`,
        r.publisher ? `${r.publisher},` : "",
        `${year}.`,
        isbn,
      ]
        .filter(Boolean)
        .join(" "),
    );
  }

  if (style === "ieee") {
    return tidy(
      [
        `${ieeeAuthors(r.authors)},`,
        `*${ensureDot(r.title)}*`,
        r.publisher ? `${r.publisher},` : "",
        `${year}.`,
        isbn,
        doiOrUrl(r),
      ]
        .filter(Boolean)
        .join(" "),
    );
  }

  if (style === "chicago17") {
    return tidy(
      [
        `${chicagoAuthors(r.authors)}.`,
        `*${r.title}*.`,
        r.publisher ? `${r.publisher},` : "",
        `${year}.`,
        isbn,
      ]
        .filter(Boolean)
        .join(" "),
    );
  }

  const authors = r.authors.length ? apaAuthors(r.authors) : NO_AUTHOR[lang];
  return tidy(
    [
      `${authors} (${year}).`,
      `*${ensureDot(r.title)}*`,
      r.publisher ? `${r.publisher}.` : "",
      isbn,
    ]
      .filter(Boolean)
      .join(" "),
  );
};

/**
 * Renders a record in the requested style.
 *
 * `index` is only meaningful for IEEE, which is a numbered reference style:
 * when a list position is supplied the output is prefixed with `[n]`.
 */
export const formatCitation = (
  r: CitationRecord,
  style: CitationStyle,
  lang: Language,
  index?: number,
): string => {
  const body = r.kind === "book" ? formatBook(r, style, lang) : formatArticle(r, style, lang);
  return style === "ieee" && typeof index === "number" ? `[${index}] ${body}` : body;
};

export const CITATION_STYLES: { id: CitationStyle; label: string }[] = [
  { id: "apa7", label: "APA 7" },
  { id: "mla9", label: "MLA 9" },
  { id: "chicago17", label: "Chicago 17" },
  { id: "ieee", label: "IEEE" },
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
