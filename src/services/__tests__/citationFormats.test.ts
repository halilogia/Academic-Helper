import { describe, it, expect } from 'vitest';
import { CitationRecord, CitationStyle } from '../../types';
import {
    formatCitation,
    toBibTeX,
    toRis,
    serializeExport,
    exportFileName,
    citationToHtml,
    citationToPlainText,
} from '../citationFormats';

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

const styles: CitationStyle[] = ['apa7', 'mla9', 'chicago17'];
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

    it('formats books for all three styles with ISBN', () => {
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

describe('html / plain text helpers', () => {
    it('converts *...* to <i> and escapes html', () => {
        expect(citationToHtml('*Felsefe* & <script>')).toBe('<i>Felsefe</i> &amp; &lt;script&gt;');
    });

    it('strips markup for clipboard', () => {
        expect(citationToPlainText('a *b* c')).toBe('a b c');
    });
});

