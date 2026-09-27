import { CitationAuthor, CitationKind, CitationRecord } from '../types';

/**
 * Reads a reference list the way a person would paste it out of a PDF.
 *
 * This is deliberately heuristic: it recognises the shapes produced by the
 * styles the app already renders (APA, MLA, Chicago, Turabian, IEEE, Harvard,
 * GB/T 7714) rather than pretending to be a full CSL parser. Anything it cannot
 * make sense of still becomes a record with a title, so nothing is silently lost.
 */

const YEAR = /\b(1[5-9]\d{2}|20\d{2}|21\d{2})\b/;
const VOLUME_ISSUE = /\b(\d+)\s*(?:\(\s*(\d+)\s*\))/;
const PAGES = /\b(?:pp?\.?\s*)?(\d+\s*[-–—]\s*\d+|\be\d+\b)\b/i;
const DOI = /\b10\.\d{4,9}\/[-._;()/:A-Za-z0-9]+/;
const ISBN = /\b(?:97[89][- ]?)?(?:\d[- ]?){9}[\dXx]\b/;

/** Headings that introduce a reference list, in the languages the app supports. */
const SECTION_HEADINGS = /^\s*(references|bibliography|works cited|literature cited|kaynakça|kaynaklar|bibliyografya)\s*:?\s*$/i;

const isHeading = (line: string): boolean => SECTION_HEADINGS.test(line);

/** `[3]`, `3.`, `3)`, `-` at the start of a line, the optional list marker. */
const ENTRY_MARKER = /^\s*(?:[([]?\s*(\d{1,3})\s*[.)\]]|[•·▪–-])\s+/;
const LEADING_MARKER = /^(?:\[\d+\]|\d+\s*[.)\]])\s*/;

export interface ReferenceSplit {
    entries: string[];
    /** Index of the line the reference section starts at, or -1. */
    startedAt: number;
}

/**
 * A record boundary inside a single line: a sentence end (or the end of a DOI,
 * which is a run of digits), then a surname with initials, then a year. PDF
 * text extraction frequently loses the line breaks, so this is the fallback
 * when the line-based split found only one entry.
 */
const ONE_LINE_BOUNDARY =
    /(?<=[.\d])[ \t]+(?=[A-ZÀ-Þ][\p{L}'’.-]+(?:,[ \t]+[A-Z][\p{L}.]*)?[,\s][\s\S]{0,60}?(?:1[5-9]\d{2}|20\d{2}|[Ee]t[ \t]+al)\b)/gu;

const splitSingleLine = (text: string): string[] => text.split(ONE_LINE_BOUNDARY).filter(Boolean);

/**
 * A run of text only counts as a reference if it carries the one thing every
 * reference has: a year, or a quoted title. Without this, a stray sentence in
 * the pasted text would come back as a record.
 */
const looksLikeReference = (entry: string): boolean =>
    YEAR.test(entry) || /["“«][^"“”«»]{4,}["”»]/.test(entry);

/**
 * Finds the reference section and splits it into entries.
 *
 * Reference lists reach the app in three shapes, and all three are handled:
 * numbered or bulleted markers, one entry per line, and — because PDF text
 * extraction often loses the line breaks — one long line.
 */
export const splitReferenceList = (text: string): ReferenceSplit => {
    const lines = text.replace(/\r\n?/g, '\n').split('\n');
    const headingIndex = lines.findIndex(isHeading);
    const body = headingIndex >= 0 ? lines.slice(headingIndex + 1) : lines;

    const hasMarkers = body.some((line) => ENTRY_MARKER.test(line));
    const entries: string[] = [];
    let current: string[] = [];
    const flush = () => {
        if (current.length) entries.push(current.join(' '));
        current = [];
    };

    /**
     * A line that starts a new entry: it carries a list marker, or it looks
     * like the start of a reference (authors followed by a year, or a quoted
     * title). Everything else is a continuation of the entry above it, which is
     * what lets a reference wrapped over two lines stay in one piece.
     */
    const startsEntry = (line: string): boolean =>
        ENTRY_MARKER.test(line) ||
        // The year sits right after the authors, and the authors' initials are
        // full stops, so this cannot exclude periods.
        /^.{0,60}?[([]?\s*(?:1[5-9]\d{2}|20\d{2}|21\d{2})\b/.test(line) ||
        /^["“«]/.test(line);

    for (const line of body) {
        if (isHeading(line)) break;
        const trimmed = line.trim();
        if (!trimmed) {
            flush();
            continue;
        }
        if (hasMarkers && ENTRY_MARKER.test(trimmed)) {
            flush();
            current.push(trimmed.replace(ENTRY_MARKER, ''));
            continue;
        }
        if (!hasMarkers && current.length && startsEntry(trimmed)) flush();
        current.push(trimmed);
    }
    flush();

    const raw = entries
        .map((entry) => entry.replace(/\s+/g, ' ').trim())
        .filter((entry) => entry.length > 12);

    // One long run means the line structure was lost; try the boundary regex.
    const result =
        raw.length === 1 && raw[0].length > 150 ? splitSingleLine(raw[0]) : raw;

    return {
        entries: result
            .map((entry) => entry.trim())
            .filter((entry) => entry.length > 12 && looksLikeReference(entry)),
        startedAt: headingIndex,
    };
};

/**
 * Strips the punctuation that separates an author from the next field, but
 * keeps the full stop of a lone initial: "Kaya, E." must not become "Kaya, E".
 */
const normaliseAuthor = (part: string): string => {
    const stripped = part.replace(/[.;]+$/, '').trim();
    const last = stripped.split(/\s+/).pop() ?? '';
    return /^[A-ZÀ-Þ]$/.test(last) ? `${stripped}.` : stripped;
};

/** Turns "Yılmaz, A., & Kaya, E." into structured authors. */
const parseAuthors = (raw: string): CitationAuthor[] => {
    const cleaned = raw
        .replace(/\bet\s+al\.?/gi, '')
        .replace(/\band\b/gi, ';')
        .replace(/&+/g, ';')
        .replace(/\s*;\s*|\s{2,}/g, ';');

    return cleaned
        .split(';')
        .map((part) => normaliseAuthor(part.trim()))
        .filter(Boolean)
        .map((part) => {
            if (part.includes(',')) {
                const [family, given] = part.split(',');
                return { family: family.trim(), given: given?.trim() || undefined };
            }
            const words = part.split(/\s+/);
            if (words.length === 1) return { family: words[0] };
            return { family: words[words.length - 1], given: words.slice(0, -1).join(' ') };
        });
};

const stripItalicMarkers = (raw: string): string => raw.replace(/[*_]/g, '');

/** `Yılmaz, A. (2021) 'Title', Felsefe Dergisi, 12(3), 45-67.` */
const parseAuthorDate = (entry: string): Partial<CitationRecord> | null => {
    const match = entry.match(/^(.*?)[.,]?\s*\((\d{4}[a-z]?)\)\s*[.,]?\s*(.*)$/);
    if (!match) return null;
    const [, authorPart, year, rest] = match;
    const afterYear = stripItalicMarkers(rest);
    const quoted = afterYear.match(/['"“”«»]?(.+?)['"“”«»]?\s*[.,]/);
    const title = (quoted?.[1] ?? '').trim();
    const tail = quoted ? afterYear.slice((quoted.index ?? 0) + quoted[0].length).replace(/^[.,\s]+/, '') : '';
    const pages = tail.match(PAGES)?.[1]?.replace(/\s+/g, '');
    const volumeIssue = tail.match(VOLUME_ISSUE);
    const container = stripItalicMarkers(
        tail
            // Drop the pages first, then the volume(issue), so neither leaks
            // into the journal name.
            .replace(/,?\s*(?:\d+\s*[-–—]\s*\d+|\be\d+\b|\bpp?\.?\s*\d+).*$/i, '')
            .replace(/,?\s*\d+\s*\(\s*\d+\s*\).*$/, '')
            .replace(/[.,\s]+$/, ''),
    );

    return {
        authors: parseAuthors(authorPart),
        year,
        title,
        container: container || undefined,
        volume: volumeIssue?.[1],
        issue: volumeIssue?.[2],
        pages,
    };
};

/** `[2] A. Yılmaz and E. Kaya, "Title," Felsefe Dergisi, vol. 12, no. 3, pp. 45-67, 2021.` */
const parseNumbered = (entry: string): Partial<CitationRecord> | null => {
    const afterAuthors = entry.replace(/^(?:\d+|[•·▪–-])\s*/, '');
    // IEEE and Turabian quote the title of an article; requiring the quotes is
    // what keeps author initials from being read as a one-word title.
    const quoted = afterAuthors.match(/["“«]([^"“”«»]{4,})["”»]/);

    if (!quoted || quoted.index === undefined) {
        // A book has an italic, not a quoted, title — and plain text cannot see
        // italics. The title runs up to the first sentence end before the
        // publisher clause.
        const year = afterAuthors.match(YEAR);
        if (!year || year.index === undefined) return null;
        const head = afterAuthors.slice(0, year.index).replace(/[,.\s]+$/, '');
        const authorEnd = head.indexOf(', ');
        if (authorEnd <= 0) return null;
        const middle = head.slice(authorEnd + 2);
        const sentenceEnd = middle.indexOf('. ');
        const title = (sentenceEnd > 0 ? middle.slice(0, sentenceEnd) : middle).trim();
        if (title.length < 3) return null;
        return {
            authors: parseAuthors(head.slice(0, authorEnd)),
            title,
            year: year[1],
        };
    }

    const authorPart = afterAuthors.slice(0, quoted.index).replace(/[.,\s]+$/, '');
    const rest = afterAuthors.slice(quoted.index + quoted[0].length);
    const pages = rest.match(PAGES)?.[1]?.replace(/\s+/g, '');
    const volume = rest.match(/\bvol\.\s*(\d+)/i)?.[1] ?? rest.match(VOLUME_ISSUE)?.[1];
    const issue = rest.match(/\bno\.\s*(\d+)/i)?.[1] ?? rest.match(VOLUME_ISSUE)?.[2];
    const container = stripItalicMarkers(
        rest.replace(/,?\s*(?:\bvol\.|vol\.|\bno\.|no\.|\d+\s*\(\d+\)).*$/i, '').replace(/[.,\s]+$/, ''),
    );

    return {
        authors: parseAuthors(authorPart),
        title: stripItalicMarkers(quoted[1]).replace(/[.,]$/, ''),
        year: rest.match(YEAR)?.[1],
        container: container || undefined,
        volume,
        issue,
        pages,
    };
};

/** `Kant, I. Saf Aklın Eleştirisi[M]. Cambridge: Cambridge Press, 1781.` */
const parseGb = (entry: string): Partial<CitationRecord> | null => {
    const marker = entry.match(/\[(J|M|C|D|CP|EB\/OL)\]/i);
    if (!marker) return null;
    const type = marker[1].toUpperCase();
    const head = entry.slice(0, marker.index ?? 0).replace(/[.,]\s*$/, '');
    const rest = stripItalicMarkers(entry.slice((marker.index ?? 0) + marker[0].length));
    const year = rest.match(YEAR)?.[1];
    const pages = rest.match(/:\s*(\d+\s*[-–—]\s*\d+)/)?.[1]?.replace(/\s+/g, '');
    const volumeIssue = rest.match(VOLUME_ISSUE);
    const authorPart = head.replace(/\s+/, ' ');
    const titleEnd = authorPart.search(/[.]\s+[A-ZÀ-ÿ]/);
    const authors = titleEnd > 0 ? authorPart.slice(0, titleEnd) : authorPart;
    const title = titleEnd > 0 ? authorPart.slice(titleEnd + 1) : '';
    const container = rest
        .replace(/[,:]?\s*\d{4}.*$/, '')
        .replace(/[.,\s]+$/, '');

    return {
        kind: type === 'M' ? ('book' as CitationKind) : ('article' as CitationKind),
        authors: parseAuthors(authors.replace(/([A-ZÀ-Þ]{2,})\s+([A-ZÀ-Þ])/g, '$1, $2')),
        title: title.replace(/[.,\s]+$/, ''),
        year,
        container: container || undefined,
        volume: volumeIssue?.[1],
        issue: volumeIssue?.[2],
        pages,
    };
};

/** Last resort: keep the whole entry as the title so nothing disappears. */
const parseOpaque = (entry: string, index: number): CitationRecord => {
    const doi = entry.match(DOI)?.[0];
    const isbn = entry.match(ISBN)?.[0];
    return {
        kind: 'article',
        authors: [],
        title: stripItalicMarkers(entry.replace(DOI, '').replace(ISBN, '').replace(/[.,\s]+$/, '')),
        year: entry.match(YEAR)?.[1],
        doi,
        isbn,
        url: doi ? `https://doi.org/${doi}` : undefined,
        sourceId: `scan:${index + 1}`,
    };
};

const applyCommon = (record: Partial<CitationRecord>, entry: string): Partial<CitationRecord> => {
    const doi = entry.match(DOI)?.[0];
    const isbn = entry.match(ISBN)?.[0];
    return {
        ...record,
        doi: record.doi ?? doi,
        isbn: record.isbn ?? isbn,
        url: record.url ?? (doi ? `https://doi.org/${doi}` : undefined),
    };
};

/** Parses one reference entry into a record. */
export const parseReference = (entry: string, index = 0): CitationRecord => {
    const clean = entry.replace(LEADING_MARKER, '').replace(/\s+/g, ' ').trim();

    const candidate = parseGb(clean) ?? parseAuthorDate(clean) ?? parseNumbered(clean) ?? parseOpaque(clean, index);
    const record = applyCommon(candidate, clean);

    return {
        kind: record.kind ?? 'article',
        authors: record.authors ?? [],
        title: (record.title ?? '').trim(),
        year: record.year?.trim(),
        container: record.container?.trim() || undefined,
        volume: record.volume?.trim(),
        issue: record.issue?.trim(),
        pages: record.pages?.trim(),
        publisher: record.publisher?.trim(),
        doi: record.doi?.trim(),
        isbn: record.isbn?.trim(),
        url: record.url?.trim(),
        sourceId: `scan:${index + 1}`,
    };
};

/** Parses a whole reference list. */
export const parseReferenceList = (text: string): CitationRecord[] =>
    splitReferenceList(text).entries.map((entry, index) => parseReference(entry, index));

/** How many characters a reference section is likely to start at, or -1. */
export const referenceSectionStart = (text: string): number => splitReferenceList(text).startedAt;
