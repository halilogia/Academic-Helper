import { CitationAuthor, CitationRecord, Language } from '../types';

/**
 * Author-name rendering and the small text helpers shared by every style.
 * Each style differs only in how it orders and punctuates the names, so they
 * all live here rather than inside the per-style formatters.
 */

export const NO_DATE: Record<Language, string> = { en: 'n.d.', tr: 't.y.' };
export const NO_AUTHOR: Record<Language, string> = { en: 'No Author', tr: 'Yazar Yok' };

/** Page ranges use an en dash in the Western styles. */
export const pp = (pages: string) => pages.replace(/-+/g, '–');
/** GB/T 7714 writes page ranges with a plain hyphen. */
export const ppHyphen = (pages: string) => pages.replace(/[–—]/g, '-');
export const ensureDot = (s: string) => (s.endsWith('.') ? s : `${s}.`);
export const tidy = (s: string) => s.replace(/\s+/g, ' ').trim();

/** Initials with a trailing dot, hyphenated names keep the hyphen. */
export const initialsWithDots = (given: string): string =>
  given
    .split(/\s+/)
    .filter(Boolean)
    .map((token) => token.split('-').map((part) => `${part.charAt(0).toUpperCase()}.`).join('-'))
    .join(' ');

/** Initials without dots, e.g. `A` or `JP`. */
export const initialsPlain = (given: string): string =>
  given
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toLocaleUpperCase())
    .join('');

/** APA 7: Family, G. G. — list up to 20 authors, then "… Last". */
export const apaAuthors = (authors: CitationAuthor[]): string => {
  const render = (a: CitationAuthor) => {
    const initials = initialsWithDots(a.given || '');
    return initials ? `${a.family}, ${initials}` : a.family;
  };

  if (authors.length > 20) {
    const first19 = authors.slice(0, 19).map(render).join(', ');
    return `${first19}, . . . ${render(authors[authors.length - 1])}`;
  }

  if (authors.length === 1) return render(authors[0]);
  if (authors.length === 2) return `${render(authors[0])}, & ${render(authors[1])}`;

  const head = authors.slice(0, -1).map(render).join(', ');
  return `${head}, & ${render(authors[authors.length - 1])}`;
};

/** Chicago / Turabian: first author inverted, the rest in natural order. */
export const chicagoAuthors = (authors: CitationAuthor[]): string => {
  if (authors.length === 0) return '';
  const [first, ...rest] = authors;
  const lead = [first.family, first.given].filter(Boolean).join(', ');
  const tail = rest.map((a) => [a.given, a.family].filter(Boolean).join(' ')).join(', ');
  return tail ? `${lead}, and ${tail}` : lead;
};

/** MLA: first author inverted, 3+ authors collapse to "et al." */
export const mlaAuthors = (authors: CitationAuthor[]): string => {
  if (authors.length === 0) return '';
  if (authors.length === 1) return [authors[0].family, authors[0].given].filter(Boolean).join(', ');
  if (authors.length === 2) {
    return `${authors[0].family}, ${authors[0].given ?? ''}, and ${authors[1].family}`.trim();
  }
  return `${authors[0].family}, ${authors[0].given ?? ''}, et al`.trim();
};

/** IEEE: initials precede the family name — "A. Yilmaz", "J.-P. Dupont". */
export const ieeeAuthors = (authors: CitationAuthor[]): string => {
  if (authors.length === 0) return '';
  const one = (a: CitationAuthor) => {
    const initials = initialsWithDots(a.given || '');
    return initials ? `${initials} ${a.family}` : a.family;
  };
  if (authors.length === 1) return one(authors[0]);
  if (authors.length === 2) return `${one(authors[0])} and ${one(authors[1])}`;
  return `${one(authors[0])} et al.`;
};

/** Harvard: "Yılmaz, A." for every author, 3+ collapse to "et al." */
export const harvardAuthors = (authors: CitationAuthor[]): string => {
  if (authors.length === 0) return '';
  const one = (a: CitationAuthor) => {
    const initials = initialsWithDots(a.given || '');
    return initials ? `${a.family}, ${initials}` : a.family;
  };
  if (authors.length === 1) return one(authors[0]);
  if (authors.length === 2) return `${one(authors[0])} and ${one(authors[1])}`;
  return `${one(authors[0])} et al.`;
};

/** Turabian: first author inverted, the rest in natural order, "and" before the last. */
export const turabianAuthors = (authors: CitationAuthor[]): string => {
  if (authors.length === 0) return '';
  const natural = (a: CitationAuthor) => [a.given, a.family].filter(Boolean).join(' ');
  const lead = [authors[0].family, authors[0].given].filter(Boolean).join(', ');
  if (authors.length === 1) return lead;
  if (authors.length === 2) return `${lead}, and ${natural(authors[1])}`;
  return `${lead}, et al.`;
};

/** GB/T 7714: `YILMAZ A` — upper-case surname, initials without dots. */
export const gbtAuthors = (authors: CitationAuthor[]): string => {
  if (authors.length === 0) return '';
  const one = (a: CitationAuthor) => {
    const initials = initialsPlain(a.given || '');
    return `${a.family.toLocaleUpperCase()}${initials ? ` ${initials}` : ''}`;
  };
  if (authors.length === 1) return one(authors[0]);
  if (authors.length === 2) return `${one(authors[0])}, ${one(authors[1])}`;
  // The standard uses the CJK 等 marker; Latin output uses "et al." instead.
  // No trailing full stop: the callers add the sentence punctuation.
  return `${one(authors[0])}, et al`;
};

/** DOI link preferred, otherwise the record URL. */
export const doiOrUrl = (r: CitationRecord) => (r.doi ? `https://doi.org/${r.doi}` : r.url || '');
