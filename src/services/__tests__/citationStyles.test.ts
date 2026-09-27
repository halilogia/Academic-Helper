import { describe, it, expect } from 'vitest';

import { CitationRecord, CitationStyle } from '../../types';
import { formatCitation, isNumberedStyle, NUMBERED_STYLES } from '../citationFormats';

/**
 * Style-specific expectations. The shared invariants (no empty segments, no
 * double punctuation) live in `citationFormats.test.ts` and run over every
 * registered style.
 */

const article: CitationRecord = {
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

const book: CitationRecord = {
    kind: 'book',
    authors: [{ family: 'Kant', given: 'Immanuel' }],
    year: '1781',
    title: 'Saf Aklın Eleştirisi',
    publisher: 'Cambridge Press',
    isbn: '9780521',
    sourceId: '9780521',
};

const manyAuthors = (): CitationRecord => ({
    ...article,
    authors: [
        { family: 'A', given: 'One' },
        { family: 'B', given: 'Two' },
        { family: 'C', given: 'Three' },
    ],
});

describe('numbered styles', () => {
    it('numbers exactly the reference-list styles', () => {
        expect(NUMBERED_STYLES).toEqual(['ieee', 'gb7714']);
    });

    it('prefixes [n] for every numbered style', () => {
        for (const style of NUMBERED_STYLES) {
            expect(formatCitation(article, style, 'en', 2)).toMatch(/^\[2\] /);
            expect(isNumberedStyle(style)).toBe(true);
        }
    });

    it('leaves the author-date styles unnumbered', () => {
        for (const style of ['apa7', 'mla9', 'chicago17', 'harvard', 'turabian'] as CitationStyle[]) {
            expect(formatCitation(article, style, 'en', 3)).not.toMatch(/^\[\d+\]/);
            expect(isNumberedStyle(style)).toBe(false);
        }
    });

    it('omits the number when no list position is given', () => {
        for (const style of NUMBERED_STYLES) {
            expect(formatCitation(article, style, 'en')).not.toMatch(/^\[\d+\]/);
        }
    });
});

describe('Harvard', () => {
    it('formats an article with a single-quoted title and an italic volume', () => {
        expect(formatCitation(article, 'harvard', 'en')).toBe(
            'Yılmaz, A. and Kaya, E. (2021) ‘Bir Çalışma’, *Felsefe Dergisi*, *12*(3), pp. 45–67. https://doi.org/10.1234/abc.5678',
        );
    });

    it('formats a book with an italic title and the publisher', () => {
        expect(formatCitation(book, 'harvard', 'en')).toBe(
            'Kant, I. (1781) *Saf Aklın Eleştirisi.* Cambridge Press. ISBN 9780521.',
        );
    });

    it('inverts every author and collapses 3+ to "et al."', () => {
        expect(formatCitation(manyAuthors(), 'harvard', 'en')).toContain('A, O. et al. (2021)');
    });

    it('uses the local no-date marker', () => {
        expect(formatCitation({ ...article, year: undefined }, 'harvard', 'tr')).toContain('(t.y.)');
    });
});

describe('Turabian', () => {
    it('formats a bibliography entry for an article', () => {
        expect(formatCitation(article, 'turabian', 'en')).toBe(
            'Yılmaz, Ahmet, and Elif Kaya. “Bir Çalışma.” *Felsefe Dergisi* 12, no. 3 (2021): 45–67. https://doi.org/10.1234/abc.5678',
        );
    });

    it('italics the journal title but not the volume, issue and year', () => {
        expect(formatCitation(article, 'turabian', 'en')).toMatch(/\*Felsefe Dergisi\* 12, no\. 3 \(2021\)/);
    });

    it('formats a book with the publisher and the year', () => {
        expect(formatCitation(book, 'turabian', 'en')).toBe(
            'Kant, Immanuel. *Saf Aklın Eleştirisi.* Cambridge Press, 1781. ISBN 9780521.',
        );
    });

    it('collapses 3+ authors to "et al."', () => {
        expect(formatCitation(manyAuthors(), 'turabian', 'en')).toContain('A, One, et al.');
    });
});

describe('GB/T 7714', () => {
    it('marks a journal article with [J] and a hyphenated page range', () => {
        expect(formatCitation(article, 'gb7714', 'en')).toBe(
            'YILMAZ A, KAYA E. Bir Çalışma[J]. Felsefe Dergisi, 2021, 12(3): 45-67. https://doi.org/10.1234/abc.5678',
        );
    });

    it('marks a book with [M]', () => {
        expect(formatCitation(book, 'gb7714', 'en')).toBe(
            'KANT I. Saf Aklın Eleştirisi[M]. Cambridge Press, 1781. ISBN 9780521.',
        );
    });

    it('upper-cases the surname and drops the dots from the initials', () => {
        expect(formatCitation(article, 'gb7714', 'en')).toContain('YILMAZ A, KAYA E.');
    });

    it('collapses 3+ authors to "et al." without doubling the full stop', () => {
        const out = formatCitation(manyAuthors(), 'gb7714', 'en');
        expect(out).toContain('A O, et al. Bir Çalışma[J].');
        expect(out).not.toContain('..');
    });

    it('survives a record with no metadata at all', () => {
        const bare: CitationRecord = { kind: 'article', authors: [], title: 'Başlıksız', sourceId: 'x' };
        expect(formatCitation(bare, 'gb7714', 'en')).toBe('Başlıksız[J]. n.d.');
    });
});
