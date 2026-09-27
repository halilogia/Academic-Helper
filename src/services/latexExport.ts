import { AbstractPage, CitationRecord, CitationStyle, FormData, Language, TocPage } from "../types";
import { citeKeys, referencesBib } from "./citationFormats";
import { babelLanguage } from "../constants";
import { richTextToLatex } from "./richText";

/**
 * LaTeX output for the cover, the optional abstract / table-of-contents pages
 * and the bibliography.
 *
 * The preamble mirrors the printed layout: A4, the same 3 cm / 2.5 cm margins
 * the app previews, and Times New Roman via `newtxtext`, so the compiled
 * document matches the PDF.
 */

const LATEX_ESCAPES: [RegExp, string][] = [
    [/\\/g, "\\textbackslash{}"],
    [/([&%$#_{}])/g, "\\$1"],
    [/\^/g, "\\textasciicircum{}"],
    [/~/g, "\\textasciitilde{}"],
];

const tex = (raw: string): string => LATEX_ESCAPES.reduce((acc, [re, rep]) => acc.replace(re, rep), raw);

/** LaTeX is diacritic-based, so Turkish characters are written as macros. */
const LATEX_TURKISH: Record<string, string> = {
    'ç': '\\c{c}', 'Ç': '\\c{C}', 'ğ': '\\u{g}', 'Ğ': '\\u{G}', 'ı': '\\i{}', 'İ': '\\.{I}',
    'ö': '\\"{o}', 'Ö': '\\"{O}', 'ş': '\\c{s}', 'Ş': '\\c{S}', 'ü': '\\"{u}', 'Ü': '\\"{U}',
    'â': '\\^a', 'Â': '\\^A', 'î': '\\^i', 'Î': '\\^I', 'û': '\\^u', 'Û': '\\^U',
};

const texTr = (raw: string): string =>
    tex(raw).replace(/[çÇğĞıİöÖşŞüÜâÂîÎûÛ]/g, (c) => LATEX_TURKISH[c] ?? c);

const lines = (...rows: (string | null | undefined)[]): string =>
    rows.filter((row): row is string => Boolean(row && row.trim())).join(" \\\n");

const PAGES = "\\newpage";

export const coverPageLatex = (form: FormData): string =>
    lines(
        "\\begin{titlepage}",
        "\\centering",
        `{\\fontsize{16}{20}\\selectfont\\bfseries ${texTr(form.headerLine1)}\\\\[4pt]`,
        `{\\fontsize{16}{20}\\selectfont\\bfseries ${texTr(form.headerLine2)}\\\\[4pt]`,
        `{\\fontsize{16}{20}\\selectfont\\bfseries ${texTr(form.headerLine3)}\\par}`,
        "\\vspace{2cm}",
        `{\\fontsize{14}{18}\\selectfont\\bfseries ${texTr(form.subject)}\\par}`,
        "\\vspace{0.6cm}",
        `{\\fontsize{12}{16}\\selectfont ${texTr(form.assignmentType)}\\par}`,
        "\\vspace{1.5cm}",
        `{\\fontsize{12}{16}\\selectfont ${texTr(form.studentName)}\\\\ ${texTr(form.studentNumber)}\\par}`,
        `{\\fontsize{12}{16}\\selectfont ${texTr(form.advisorLabel)}: ${texTr(form.advisorName)}\\par}`,
        "\\vfill",
        `{\\fontsize{12}{16}\\selectfont ${texTr(form.city)}\\\\ ${texTr(form.year)}\\par}`,
        "\\end{titlepage}",
    );

const KEYWORDS_LABEL = "Keywords";

export const abstractPageLatex = (page: AbstractPage, keys: string[] = []): string | null => {
    if (!page.enabled) return null;
    return lines(
        `\\section*{${texTr(page.title || "Abstract")}}`,
        applyCiteKeys(richTextToLatex(page.body), keys).replace(/(.{100,120}?)\s(?=\S)/g, "$1\n"),
        page.keywords.trim() ? `\\vspace{0.5cm}\\noindent\\textbf{${KEYWORDS_LABEL}}: ${texTr(page.keywords)}` : null,
    );
};

export const tocPageLatex = (page: TocPage): string | null => {
    if (!page.enabled) return null;
    const rows = page.items
        .filter((item) => item.title.trim())
        .map((item) => `\\noindent ${texTr(item.title)} \\dotfill ${texTr(item.page)}\\par`);
    return lines(
        `\\section*{${texTr(page.title || "Contents")}}`,
        rows.length > 0 ? rows.join("\n") : "\\noindent\\textit{(empty)}",
    );
};

export const bibliographyLatex = (records: CitationRecord[], style: CitationStyle): string | null => {
    const usable = records.filter((record) => record.title.trim());
    if (usable.length === 0) return null;
    const keys = citeKeys(usable);
    const entries = usable.map((record, index) => {
        const authors = record.authors.map((a) => texTr([a.family, a.given].filter(Boolean).join(", "))).join(" and ") || "\\textit{Anon.}";
        const year = record.year ? record.year : "n.d.";
        const container = record.container ? `\\emph{${texTr(record.container)}}` : "";
        const volume = record.volume ? `\\textbf{${texTr(record.volume)}}` : "";
        const pages = record.pages ? texTr(record.pages.replace(/-+/g, "--")) : "";
        const doi = record.doi
            ? ` \\href{https://doi.org/${record.doi}}{doi:${texTr(record.doi)}}`
            : record.url
              ? ` \\url{${texTr(record.url)}}`
              : "";
        const body = [authors, `\\emph{${texTr(record.title)}}`, container, volume, year, pages]
            .filter(Boolean)
            .join(", ");
        // IEEE numbers entries by order, so no separate label is emitted here.
        return `\\bibitem{${keys[index]}}${style === "ieee" ? "" : " "}${body}${doi}.`;
    });
    return lines("\\begin{thebibliography}{99}", entries.join("\n"), "\\end{thebibliography}");
};

/**
 * Turns citation keys written in the running text into `\cite{...}`.
 *
 * Accepted spellings, longest first so `[@key]` wins over `[key]`:
 * `[@key]`, `@key` and `[key]`. Only keys that exist in the library are
 * replaced, so a bracketed aside is left untouched.
 */
export const applyCiteKeys = (text: string, keys: string[]): string => {
  if (keys.length === 0) return text;
  const alternation = [...keys].sort((a, b) => b.length - a.length).join("|");
  const patterns = [
    new RegExp(`\\[@(${alternation})\\]`, "g"),
    new RegExp(`@(${alternation})\\b`, "g"),
    new RegExp(`\\[(${alternation})\\]`, "g"),
  ];
  return patterns.reduce(
    (acc, pattern) => acc.replace(pattern, (_match, key: string) => `\\cite{${key}}`),
    text,
  );
};

/** The library as a standalone `.bib` file, with the same keys the `.tex` uses. */
export const referencesLatex = (records: CitationRecord[]): string | null => {
  const usable = records.filter((record) => record.title.trim());
  if (usable.length === 0) return null;
  return referencesBib(usable);
};

/** Cite keys of every usable record, in library order. */
export const libraryCiteKeys = (records: CitationRecord[]): string[] =>
  citeKeys(records.filter((record) => record.title.trim()));

export interface LatexOptions {
    form: FormData;
    abstractPage: AbstractPage;
    tocPage: TocPage;
    records: CitationRecord[];
    style: CitationStyle;
    /** Title used for the document, e.g. the assignment subject. */
    title?: string;
    /**
     * `inline` embeds `thebibliography` in the document. `file` leaves the
     * entries in a companion `references.bib` and only wires up `\cite`.
     */
    bibliography?: 'inline' | 'file';
    /**
     * Language of the document, not of the interface. Picks the `babel`
     * package; Turkish needs it for its dotted/dotless i conventions.
     */
    contentLanguage?: Language;
}

export const REFERENCES_BIB_FILE = 'references.bib';

/** `\cite` needs a citation package; natbib works for every bibliography mode. */
const citePreamble = (): string[] => ['\\usepackage{natbib}'];

/**
 * The `biblatex`/`natbib` style that matches each citation style. Only IEEE has
 * a dedicated IEEE style; numbered styles map to `unsrt` and the author-date
 * ones to `plainnat`.
 */
export const BIBLIOGRAPHY_STYLES: Record<CitationStyle, string> = {
    apa7: 'plainnat',
    mla9: 'plainnat',
    chicago17: 'plainnat',
    harvard: 'plainnat',
    turabian: 'plainnat',
    ieee: 'iee',
    gb7714: 'unsrt',
};

export const bibliographyStyle = (style: CitationStyle): string => BIBLIOGRAPHY_STYLES[style];

/** A single compilable document containing every enabled page. */
export const workspaceToLatex = ({
    form,
    abstractPage,
    tocPage,
    records,
    style,
    title,
    bibliography = 'inline',
    contentLanguage = 'tr',
}: LatexOptions): string => {
    const keys = libraryCiteKeys(records);
    const hasLibrary = keys.length > 0;
    const bibliographyBlock = !hasLibrary
        ? null
          : bibliography === 'file'
            ? [
                '% Citation keys: ' + keys.join(', '),
                `\\bibliographystyle{${bibliographyStyle(style)}}`,
                `\\bibliography{${REFERENCES_BIB_FILE.replace(/\.bib$/, '')}}`,
              ].join('\n')
            : bibliographyLatex(records, style);

    const blocks = [
        coverPageLatex(form),
        abstractPageLatex(abstractPage, keys),
        tocPageLatex(tocPage),
        bibliographyBlock,
    ].filter((block): block is string => Boolean(block));

    return [
        "% Generated by Academic Helper",
        "\\documentclass[12pt,a4paper]{article}",
        "\\usepackage[utf8]{inputenc}",
        "\\usepackage[T1]{fontenc}",
        "\\usepackage[turkish]{babel}",
        `\\selectlanguage{${babelLanguage(contentLanguage)}}`,
        "\\usepackage{newtxtext}",
        ...(hasLibrary ? citePreamble() : []),
        "\\usepackage[top=3cm,bottom=3cm,left=2.5cm,right=2.5cm]{geometry}",
        "\\usepackage{hyperref}",
        "\\usepackage{titlesec}",
        "\\titleformat{\\section}{\\centering\\normalfont\\large\\bfseries}{}{0pt}{}",
        "\\setlength{\\parindent}{0pt}",
        "",
        `\\begin{document}`,
        title ? `\\begin{center}{\\large\\bfseries ${texTr(title)}}\\end{center}\n` : "",
        blocks.join(`\n\n${PAGES}\n\n`),
        "\\end{document}",
        "",
    ]
        .filter((row) => row !== "")
        .join("\n");
};

export const LATEX_FILE_NAME = "academic-helper.tex";
