import { describe, it, expect } from 'vitest';
import { CitationRecord, CitationStyle } from '../../types';
import {
    formatCitation,
    citeKey,
    citeKeys,
    toBibTeX,
    toRis,
    serializeExport,
    serializeAll,
    exportFileName,
    bulkExportFileName,
    citationToHtml,
    citationToPlainText,
} from '../citationFormats';
import { parseRis } from '../importService';

export const article: CitationRecord = {
    kind: 'article',
    authors: [
        { family: 'Yılmaz', given: 'Ahmet' },
        { family: 'Kaya', given: 'Elif' },
    ],
    year: '2021',
    title: 'Bir Çalışma',
    container: 'Felsefe Dergisi',
    volume: '12',
    issue: '3',
    pages: '45-67',
    doi: '10.1234/abc.5678',
    sourceId: '10.1234/abc.5678',
};

export const book: CitationRecord = {
    kind: 'book',
    authors: [{ family: 'Kant', given: 'Immanuel' }],
    year: '1781',
    title: 'Saf Aklın Eleştirisi',
    publisher: 'Cambridge Press',
    isbn: '9780521',
    sourceId: '9780521',
};

const styles: CitationStyle[] = ['apa7', 'mla9', 'chicago17', 'ieee'];
const allRecords = () => [article, book];

describe('formatCitation', () => {
    it('never emits empty segments or double spaces', () => {
        for (const style of styles) {
            for (const record of allRecords()) {
                const out = formatCitation(record, style, 'en');
                expect(out).not.toMatch(/ {2}/);
                expect(out).not.toMatch(/,\s*,/);
                expect(out).not.toMatch(/\.\s*\./);
            }
        }
    });

    it('formats APA 7 article with italics, volume(issue) and doi', () => {
        expect(formatCitation(article, 'apa7', 'en')).toBe(
            'Yılmaz, A., & Kaya, E. (2021). Bir Çalışma. *Felsefe Dergisi*, *12*(3), pp. 45–67. https://doi.org/10.1234/abc.5678',
        );
    });

    it('formats MLA 9 article with vol./no./pp. and full given names', () => {
        const out = formatCitation(article, 'mla9', 'en');
        expect(out).toContain('Yılmaz, Ahmet');
        expect(out).toContain('vol. 12');
        expect(out).toContain('no. 3');
        expect(out).toContain('pp. 45–67');
        expect(out).toContain('*Felsefe Dergisi*');
    });

    it('collapses 3+ MLA authors to "et al."', () => {
        const many: CitationRecord = {
            ...article,
            authors: [
                { family: 'A', given: 'One' },
                { family: 'B', given: 'Two' },
                { family: 'C', given: 'Three' },
            ],
        };
        expect(formatCitation(many, 'mla9', 'en')).toContain('et al');
    });

    it('formats Chicago 17 article in quotes with year in parentheses', () => {
        const out = formatCitation(article, 'chicago17', 'en');
        expect(out).toContain('“Bir Çalışma.”');
        expect(out).toContain('(2021): 45–67.');
        expect(out).toContain('*Felsefe Dergisi*');
        expect(out).toContain('Yılmaz, Ahmet, and Elif Kaya');
    });

    it('uses n.d. / t.y. when the year is missing', () => {
        const noYear: CitationRecord = { ...article, year: undefined };
        expect(formatCitation(noYear, 'apa7', 'en')).toContain('(n.d.)');
        expect(formatCitation(noYear, 'apa7', 'tr')).toContain('(t.y.)');
    });

    it('truncates APA author lists after the 20th author', () => {
        const many: CitationRecord = {
            ...article,
            authors: Array.from({ length: 25 }, (_, i) => ({ family: `Fam${i}`, given: `Giv${i}` })),
        };
        const out = formatCitation(many, 'apa7', 'en');
        expect(out).toContain('Fam18');
        expect(out).toContain('Fam24');
        expect(out).not.toContain('Fam19,');
    });

    it('formats books for all styles with ISBN', () => {
        for (const style of styles) {
            expect(formatCitation(book, style, 'en')).toContain('ISBN 9780521');
        }
        expect(formatCitation(book, 'apa7', 'en')).toContain('Kant, I. (1781)');
        expect(formatCitation(book, 'mla9', 'en')).toContain('Kant, Immanuel');
    });

    it('tolerates records with almost no metadata', () => {
        const bare: CitationRecord = { kind: 'article', authors: [], title: 'Başlıksız', sourceId: 'x' };
        for (const style of styles) {
            const out = formatCitation(bare, style, 'en');
            expect(out.length).toBeGreaterThan(0);
            expect(out).not.toMatch(/ {2}/);
        }
    });
});

describe('BibTeX export', () => {
    it('emits an @article entry with journal, volume, number, pages and doi', () => {
        const bib = toBibTeX(article);
        expect(bib.startsWith('@article{')).toBe(true);
        expect(bib).toContain('author = {Yılmaz, Ahmet and Kaya, Elif}');
        expect(bib).toContain('journal = {Felsefe Dergisi}');
        expect(bib).toContain('volume = {12}');
        expect(bib).toContain('number = {3}');
        expect(bib).toContain('pages = {45--67}');
        expect(bib).toContain('doi = {10.1234/abc.5678}');
        expect(bib.trimEnd().endsWith('}')).toBe(true);
    });

    it('emits @book with publisher and isbn', () => {
        const bib = toBibTeX(book);
        expect(bib.startsWith('@book{')).toBe(true);
        expect(bib).toContain('publisher = {Cambridge Press}');
        expect(bib).toContain('isbn = {9780521}');
    });

    it('escapes & and strips braces', () => {
        const bib = toBibTeX({ ...article, title: 'A & {B}' });
        expect(bib).toContain('title = {A \\& B}');
    });

    it('builds a lowercase citation key', () => {
        expect(exportFileName(article, 'bibtex')).toBe('ylmaz2021bir.bibtex');
    });

    it('falls back to "anon" when there is no author', () => {
        const anon: CitationRecord = { kind: 'book', authors: [], title: 'Work', year: '2000', sourceId: 's' };
        expect(exportFileName(anon, 'bibtex')).toBe('anon2000work.bibtex');
    });
});

describe('cite keys', () => {
    it('is the same key the BibTeX export writes', () => {
        expect(citeKey(article)).toBe('ylmaz2021bir');
        expect(toBibTeX(article)).toContain(`@article{${citeKey(article)},`);
    });

    it('de-duplicates repeated keys instead of emitting invalid BibTeX', () => {
        const twin: CitationRecord = { ...article, sourceId: 'other' };
        expect(citeKeys([article, twin])).toEqual(['ylmaz2021bir', 'ylmaz2021bir2']);
        const bib = serializeAll([article, twin], 'bibtex');
        expect(bib.match(/^@article\{/gm)).toHaveLength(2);
        expect(bib).toContain('@article{ylmaz2021bir,');
        expect(bib).toContain('@article{ylmaz2021bir2,');
    });

    it('is unaffected by the sourceId, which is a DOI or an ISBN', () => {
        const doi: CitationRecord = { ...article, sourceId: '10.1234/abc.5678' };
        const isbn: CitationRecord = { ...book, sourceId: '9780521' };
        expect(citeKey(doi)).toBe('ylmaz2021bir');
        expect(citeKey(isbn)).toBe('kant1781saf');
    });
});

describe('BibLaTeX / CSL fields', () => {
    const rich: CitationRecord = {
        ...article,
        date: '2021-05-03',
        eventDate: '2021-04-20',
        urlDate: '2026-01-15',
        language: 'en',
        shortTitle: 'Logic study',
    };

    it('writes the extra fields into the .bib entry', () => {
        const bib = toBibTeX(rich);
        expect(bib).toContain('date = {2021-05-03}');
        expect(bib).toContain('eventdate = {2021-04-20}');
        expect(bib).toContain('urldate = {2026-01-15}');
        expect(bib).toContain('langid = {en}');
    });

    it('prefixes a short title to the full title, as biblatex expects', () => {
        expect(toBibTeX(rich)).toContain('title = {Logic study: Bir Çalışma}');
    });

    it('leaves the title alone when there is no short title', () => {
        expect(toBibTeX(article)).toContain('title = {Bir Çalışma}');
    });

    it('omits the fields that are absent', () => {
        const bib = toBibTeX(article);
        expect(bib).not.toContain('urldate');
        expect(bib).not.toContain('langid');
        expect(bib).not.toContain('eventdate');
    });
});

describe('RIS export', () => {
    it('emits JOUR tags and ends with ER', () => {
        const ris = toRis(article);
        expect(ris.startsWith('TY  - JOUR')).toBe(true);
        expect(ris).toContain('AU  - Yılmaz, Ahmet');
        expect(ris).toContain('TI  - Bir Çalışma');
        expect(ris).toContain('JO  - Felsefe Dergisi');
        expect(ris).toContain('SP  - 45');
        expect(ris).toContain('DO  - 10.1234/abc.5678');
        expect(ris.trimEnd().endsWith('ER  -')).toBe(true);
    });

    it('emits BOOK tags for books', () => {
        const ris = toRis(book);
        expect(ris.startsWith('TY  - BOOK')).toBe(true);
        expect(ris).toContain('PB  - Cambridge Press');
        expect(ris).toContain('SN  - 9780521');
    });
});

describe('serializeExport', () => {
    it('dispatches to the right format', () => {
        expect(serializeExport(article, 'ris')).toBe(toRis(article));
        expect(serializeExport(article, 'bibtex')).toBe(toBibTeX(article));
    });
});

describe('IEEE style', () => {
    it('formats an article with initials-first authors, vol./no./pp. and a trailing year', () => {
        expect(formatCitation(article, 'ieee', 'en')).toBe(
            'A. Yılmaz and E. Kaya, “Bir Çalışma,” *Felsefe Dergisi*, vol. 12, no. 3, pp. 45–67, 2021. https://doi.org/10.1234/abc.5678',
        );
    });

    it('writes initials without spaces and keeps hyphens in given names', () => {
        const hyphenated: CitationRecord = {
            ...article,
            authors: [{ family: 'Dupont', given: 'Jean-Paul Marie' }],
        };
        expect(formatCitation(hyphenated, 'ieee', 'en')).toContain('J.-P. M. Dupont');
    });

    it('collapses more than two authors to "et al."', () => {
        const many: CitationRecord = {
            ...article,
            authors: [
                { family: 'A', given: 'One' },
                { family: 'B', given: 'Two' },
                { family: 'C', given: 'Three' },
            ],
        };
        expect(formatCitation(many, 'ieee', 'en')).toContain('O. A et al.');
    });

    it('formats a book with an italic title and omits the reference number by default', () => {
        const out = formatCitation(book, 'ieee', 'en');
        expect(out).toBe('I. Kant, *Saf Aklın Eleştirisi.* Cambridge Press, 1781. ISBN 9780521.');
        expect(out).not.toMatch(/^\[\d+\]/);
    });

    it('prefixes the [n] reference number when a list position is given', () => {
        expect(formatCitation(article, 'ieee', 'en', 3)).toMatch(/^\[3\] A\. Yılmaz/);
    });

    it('does not number the non-IEEE styles', () => {
        for (const style of ['apa7', 'mla9', 'chicago17'] as CitationStyle[]) {
            expect(formatCitation(article, style, 'en', 3)).not.toMatch(/^\[\d+\]/);
        }
    });
});

describe('serializeAll', () => {
    it('joins every record into a single file', () => {
        const out = serializeAll([article, book], 'ris');
        expect(out.match(/^TY {2}- /gm)).toHaveLength(2);
        expect(out).toContain('TI  - Bir Çalışma');
        expect(out).toContain('TI  - Saf Aklın Eleştirisi');
    });

    it('round-trips through the RIS parser', () => {
        const records = parseRis(serializeAll([article, book], 'ris'));
        expect(records).toHaveLength(2);
        expect(records[0].title).toBe('Bir Çalışma');
        expect(records[0].authors[0]).toEqual({ family: 'Yılmaz', given: 'Ahmet' });
        expect(records[1].kind).toBe('book');
    });

    it('uses a fixed file name for the whole library', () => {
        expect(bulkExportFileName('bibtex')).toBe('bibliography.bibtex');
        expect(bulkExportFileName('ris')).toBe('bibliography.ris');
    });
});

describe('html / plain text helpers', () => {
    it('converts *...* to <i> and escapes html', () => {
        expect(citationToHtml('*Felsefe* & <script>')).toBe('<i>Felsefe</i> &amp; &lt;script&gt;');
    });

    it('strips markup for clipboard', () => {
        expect(citationToPlainText('a *b* c')).toBe('a b c');
    });
});

