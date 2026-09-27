import { CitationAuthor, CitationKind, CitationRecord } from "../types";

/**
 * Readers for the two bibliography interchange formats the app can produce.
 *
 * Both parsers are intentionally tolerant: unknown entry types fall back to a
 * sensible default and unreadable fields are simply dropped, so a partially
 * hand-edited file still imports what it can.
 */

// --- Shared helpers ---------------------------------------------------------

/** RIS/BibTeX write "Family, Given"; some sources write "Given Family". */
export const splitAuthorName = (raw: string): CitationAuthor | null => {
  const cleaned = raw.replace(/\s*\(.*?\)\s*/g, "").replace(/\s+/g, " ").trim();
  if (!cleaned) return null;
  if (cleaned.includes(",")) {
    const [family, given] = cleaned.split(",");
    return { family: family.trim(), given: given?.trim() || undefined };
  }
  const parts = cleaned.split(" ");
  if (parts.length === 1) return { family: parts[0] };
  return { family: parts[parts.length - 1], given: parts.slice(0, -1).join(" ") };
};

/** Accent macros keyed by `<command><letter>`, e.g. `\'e` -> é, `\c{c}` -> ç. */
const ACCENTS: Record<string, string> = {
  "'a": "á", "'e": "é", "'i": "í", "'o": "ó", "'u": "ú", "'y": "ý", "'c": "ç",
  "'A": "Á", "'E": "É", "'I": "Í", "'O": "Ó", "'U": "Ú", "'C": "Ç",
  '"a': "ä", '"e': "ë", '"i': "ï", '"o': "ö", '"u': "ü", '"y': "ÿ", '"c': "ć",
  '"A': "Ä", '"E': "Ë", '"I': "Ï", '"O': "Ö", '"U': "Ü", '"C': "Ć",
  "`a": "à", "`e": "è", "`i": "ì", "`o": "ò", "`u": "ù",
  "^a": "â", "^e": "ê", "^i": "î", "^o": "ô", "^u": "û", "^c": "ĉ",
  "~a": "ã", "~n": "ñ", "~o": "õ",
  ce: "č",
  cc: "ç", cC: "Ç",
  cs: "ş", cS: "Ş",
  uu: "ů", v: "ů",
  k: "ķ", kK: "Ķ",
  r: "ř", rR: "Ř",
};

/** Standalone LaTeX macros that take no letter argument. */
const MACROS: Record<string, string> = {
  o: "ø", O: "Ø", aa: "å", AA: "Å", ae: "æ", AE: "Æ",
  oe: "œ", OE: "Œ", l: "ł", L: "Ł", i: "ı", j: "ȷ",
};

/** Single-letter macros that stand on their own (`\i` for the dotless i). */
const SINGLE_MACROS: Record<string, string> = { i: "ı", j: "ȷ", l: "ł", L: "Ł", o: "ø", O: "Ø" };

const LATEX_ESCAPES: Record<string, string> = {
  "&": "&", "%": "%", "_": "_", "#": "#", $: "$", "{": "{", "}": "}",
  "~": " ", " ": " ", "-": "‐",
};

/**
 * Best-effort LaTeX -> plain text, enough for bibliographic metadata.
 * Unrecognised macros (formatting commands such as `\textbf`) are dropped and
 * their argument is kept, so the visible text survives.
 */
export const latexToText = (raw: string): string => {
  let out = raw.replace(/\$([^$]*)\$/g, "$1");
  out = out.replace(/\\([&%_#${}~ -])/g, (_, ch: string) => LATEX_ESCAPES[ch] ?? ch);
  out = out.replace(/\\([ijloOL])(\{\})?/g, (match, ch: string) => SINGLE_MACROS[ch] ?? match);
  out = out.replace(/\\(["'`^~Hckrsuv])\{?([a-zA-Z])\}?/g, (match, command: string, letter: string) => {
    const key = `${command}${letter}`;
    if (ACCENTS[key]) return ACCENTS[key];
    return MACROS[command] ? MACROS[command] : match;
  });
  out = out.replace(/\\[a-zA-Z]+/g, "");
  out = out.replace(/[{}]/g, "");
  return out.replace(/[ \t]+/g, " ").trim();
};

const cleanField = (value: string | undefined): string | undefined => {
  if (value === undefined) return undefined;
  const cleaned = latexToText(value);
  return cleaned || undefined;
};

const yearOf = (raw: string | undefined): string | undefined => {
  if (!raw) return undefined;
  return raw.match(/\d{4}/)?.[0];
};

/** Writes a parsed string field onto a record, skipping absent values. */
const assign = (record: CitationRecord, field: string, value: string | undefined): void => {
  if (value !== undefined) Object.assign(record, { [field]: value });
};

// --- BibTeX -----------------------------------------------------------------

const BIBTEX_KINDS: Record<string, CitationKind> = {
  article: "article",
  inproceedings: "article",
  conference: "article",
  incollection: "article",
  book: "book",
  inbook: "book",
  booklet: "book",
  phdthesis: "book",
  mastersthesis: "book",
  techreport: "book",
  manual: "book",
};

/** Reads the balanced `{...}` / `(...)` body that follows an `@type` marker. */
const readBalanced = (text: string, openIndex: number): { body: string; end: number } | null => {
  const open = text[openIndex];
  const close = open === "{" ? "}" : ")";
  let depth = 0;
  let inString: '"' | null = null;
  let escaped = false;

  for (let i = openIndex; i < text.length; i += 1) {
    const ch = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === inString) inString = null;
      continue;
    }
    if (ch === '"') inString = '"';
    else if (ch === open) depth += 1;
    else if (ch === close) {
      depth -= 1;
      if (depth === 0) return { body: text.slice(openIndex + 1, i), end: i + 1 };
    }
  }
  return null;
};

/** Splits `key, field = {v}, field = "v"` on top-level commas only. */
const splitTopLevel = (body: string): string[] => {
  const parts: string[] = [];
  let depth = 0;
  let current = "";
  let inString: '"' | null = null;
  let escaped = false;

  for (const ch of body) {
    if (inString) {
      current += ch;
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === inString) inString = null;
      continue;
    }
    if (ch === '"') inString = '"';
    if (ch === "{" || ch === "(") depth += 1;
    if (ch === "}" || ch === ")") depth -= 1;
    if (ch === "," && depth === 0) {
      parts.push(current);
      current = "";
      continue;
    }
    current += ch;
  }
  if (current.trim()) parts.push(current);
  return parts.map((p) => p.trim());
};

const stripValueWrapper = (raw: string): string => {
  const value = raw.trim();
  if (
    (value.startsWith("{") && value.endsWith("}")) ||
    (value.startsWith('"') && value.endsWith('"'))
  ) {
    return value.slice(1, -1);
  }
  return value;
};

const BIBTEX_FIELDS: Record<string, keyof CitationRecord | "issue" | "isbn"> = {
  author: "authors",
  title: "title",
  shorttitle: "shortTitle",
  year: "year",
  date: "date",
  eventdate: "eventDate",
  journaltitle: "container",
  journal: "container",
  booktitle: "container",
  eventtitle: "container",
  volume: "volume",
  number: "issue",
  issue: "issue",
  pages: "pages",
  publisher: "publisher",
  isbn: "isbn",
  doi: "doi",
  url: "url",
  urldate: "urlDate",
  langid: "language",
};

export const parseBibTeX = (text: string): CitationRecord[] => {
  const clean = text.replace(/%[^\n]*/g, "");
  const records: CitationRecord[] = [];
  const marker = /@(\w+)\s*([{(])/g;
  let match: RegExpExecArray | null;

  while ((match = marker.exec(clean)) !== null) {
    const kind = (BIBTEX_KINDS[match[1].toLowerCase()] ?? "article") as CitationKind;
    const balanced = readBalanced(clean, match.index + match[0].length - 1);
    if (!balanced) continue;
    marker.lastIndex = balanced.end;

    const segments = splitTopLevel(balanced.body);
    const citeKey = segments.shift() ?? "";
    const raw: Record<string, string> = {};

    for (const segment of segments) {
      const eq = segment.indexOf("=");
      if (eq === -1) continue;
      const name = segment.slice(0, eq).trim().toLowerCase();
      // Concatenation with `#` is rare; keep the first part.
      raw[name] = stripValueWrapper(segment.slice(eq + 1).split("#")[0]);
    }

    const pick = (key: string) => cleanField(raw[key]);
    const authors = (raw.author ?? "")
      .split(/\s+and\s+/i)
      .map(splitAuthorName)
      .filter((a): a is CitationAuthor => a !== null);
    const title = pick("title");
    if (!title && authors.length === 0) continue;

    const record: CitationRecord = {
      kind,
      authors,
      title: title ?? "",
      sourceId: citeKey ? `bib:${citeKey}` : `bib:${records.length + 1}`,
    };

    for (const [name, field] of Object.entries(BIBTEX_FIELDS)) {
      if (field === "authors" || field === "title" || field === "year") continue;
      assign(record, field, pick(name));
    }
    // BibTeX writes page ranges with an en-dash pair; the rest of the app uses "45-67".
    if (record.pages) record.pages = record.pages.replace(/--+/g, "-");
    const year = yearOf(raw.year ?? raw.date);
    if (year) record.year = year;

    records.push(record);
  }

  return records;
};

// --- RIS --------------------------------------------------------------------

const RIS_KINDS: Record<string, CitationKind> = {
  BOOK: "book",
  EBOOK: "book",
  CHAP: "book",
  ECHAP: "book",
  THES: "book",
  RPRT: "book",
};

const RIS_TAGS: Record<string, keyof CitationRecord | "issue" | "isbn" | "endPage"> = {
  TI: "title",
  T1: "title",
  BT: "title",
  JO: "container",
  JF: "container",
  JA: "container",
  T2: "container",
  VL: "volume",
  IS: "issue",
  PB: "publisher",
  SN: "isbn",
  DO: "doi",
  UR: "url",
  LA: "language",
  Y2: "urlDate",
  DA: "date",
};

export const parseRis = (text: string): CitationRecord[] => {
  const records: CitationRecord[] = [];
  let current: Record<string, string> | null = null;
  const flush = () => {
    if (!current) return;
    const pick = (key: string) => cleanField(current?.[key]);
    const authors = (current.AU ?? current.A1 ?? "")
      .split(/\n\s*/)
      .map(splitAuthorName)
      .filter((a): a is CitationAuthor => a !== null);
    const title = pick("TI");
    if (title || authors.length > 0) {
      const record: CitationRecord = {
        kind: RIS_KINDS[current.TY ?? ""] ?? "article",
        authors,
        title: title ?? "",
        sourceId: `ris:${records.length + 1}`,
      };
      for (const [tag, field] of Object.entries(RIS_TAGS)) {
        if (field === "title") continue;
        assign(record, field, pick(tag));
      }
      const start = pick("SP");
      const end = pick("EP");
      if (start) record.pages = end ? `${start}-${end}` : start;
      const year = yearOf(pick("PY") ?? pick("Y1") ?? pick("DA"));
      if (year) record.year = year;
      records.push(record);
    }
    current = null;
  };

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const lineMatch = line.match(/^([A-Z][A-Z0-9])\s*-\s?(.*)$/);
    if (!lineMatch) continue;
    const [, tag, value] = lineMatch;
    if (tag === "TY") {
      flush();
      current = { TY: value.trim() };
      continue;
    }
    if (tag === "ER") {
      flush();
      continue;
    }
    if (!current) continue;
    // Repeated AU tags accumulate; everything else keeps the first value.
    current[tag] = tag === "AU" || tag === "A1" ? `${current[tag] ?? ""}\n${value.trim()}` : value.trim();
  }
  flush();

  return records;
};

export const IMPORT_EXTENSIONS = [".bib", ".ris", ".txt"] as const;

const looksLikeBibTeX = (text: string) => /@[\w]+\s*[{(]/.test(text);
const looksLikeRis = (text: string) => /^TY\s*-\s*\w+/m.test(text);

/** Dispatches on the file extension, falling back to content sniffing. */
export const parseCitationFile = (fileName: string, text: string): CitationRecord[] => {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".bib")) return parseBibTeX(text);
  if (lower.endsWith(".ris")) return parseRis(text);
  if (looksLikeBibTeX(text)) return parseBibTeX(text);
  if (looksLikeRis(text)) return parseRis(text);
  return [];
};
