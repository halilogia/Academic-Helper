import { CitationRecord, CitationStyle, Language } from '../types';
import {
    apaAuthors,
    chicagoAuthors,
    doiOrUrl,
    ensureDot,
    gbtAuthors,
    harvardAuthors,
    ieeeAuthors,
    mlaAuthors,
    NO_AUTHOR,
    NO_DATE,
    pp,
    ppHyphen,
    tidy,
    turabianAuthors,
} from './citationAuthors';

/** Adds a full stop unless the text already ends with one. */
const punctuate = (s: string) => (s.endsWith('.') ? s : `${s}.`);

/**
 * The per-style renderers. Each style only differs in the order and the
 * punctuation of the same parts, so they are kept together here and reached
 * through `formatCitation`.
 */
export const formatArticle = (r: CitationRecord, style: CitationStyle, lang: Language): string => {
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

  if (style === "harvard") {
    const vol = r.volume ? `*${r.volume}*` : "";
    const issue = r.issue ? `(${r.issue})` : "";
    const pages = r.pages ? `, pp. ${pp(r.pages)}` : "";
    return tidy(
      [
        `${harvardAuthors(r.authors)} (${year})`,
        `‘${r.title}’,`,
        r.container ? `*${r.container}*,` : "",
        `${vol}${issue}${pages}.`,
        link,
      ]
        .filter(Boolean)
        .join(" "),
    );
  }

  if (style === "turabian") {
    const vol = r.volume ? ` ${r.volume}` : "";
    const no = r.issue ? `, no. ${r.issue}` : "";
    const pages = r.pages ? `: ${pp(r.pages)}` : "";
    return tidy(
      [
        `${turabianAuthors(r.authors)}.`,
        `“${r.title}.”`,
        // Only the journal title is italic; the volume, issue and year are roman.
        r.container ? `*${r.container}*${vol}${no} (${year})${pages}.` : "",
        link,
      ]
        .filter(Boolean)
        .join(" "),
    );
  }

  if (style === "gb7714") {
    // GB/T 7714-2015: [J] journal article, [M] monograph; a document type
    // marker follows the title.
    const marker = r.kind === "book" ? "[M]" : "[J]";
    const authors = gbtAuthors(r.authors);
    const lead = authors ? `${authors}. ${r.title}${marker}.` : `${r.title}${marker}.`;
    const volume = r.volume ? `, ${r.volume}` : "";
    const issue = r.issue ? `(${r.issue})` : "";
    const pages = r.pages ? `: ${ppHyphen(r.pages)}` : "";
    const source = [r.container, `${year}${volume}${issue}`].filter(Boolean).join(", ");
    return tidy([lead, source ? punctuate(`${source}${pages}`) : "", link].filter(Boolean).join(" "));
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

export const formatBook = (r: CitationRecord, style: CitationStyle, lang: Language): string => {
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

  if (style === "harvard") {
    return tidy(
      [
        `${harvardAuthors(r.authors)} (${year})`,
        `*${ensureDot(r.title)}*`,
        r.publisher ? `${r.publisher}.` : "",
        isbn,
      ]
        .filter(Boolean)
        .join(" "),
    );
  }

  if (style === "turabian") {
    return tidy(
      [
        `${turabianAuthors(r.authors)}.`,
        `*${ensureDot(r.title)}*`,
        r.publisher ? `${r.publisher}, ${year}.` : `${year}.`,
        isbn,
      ]
        .filter(Boolean)
        .join(" "),
    );
  }

  if (style === "gb7714") {
    return tidy(
      [
        (() => {
          const authors = gbtAuthors(r.authors);
          return authors ? `${authors}. ${r.title}[M].` : `${r.title}[M].`;
        })(),
        punctuate([r.publisher, year].filter(Boolean).join(", ")),
        isbn,
        doiOrUrl(r),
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
