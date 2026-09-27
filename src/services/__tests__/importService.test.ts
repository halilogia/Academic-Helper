import { describe, it, expect } from 'vitest';

import { latexToText, parseBibTeX, parseCitationFile, parseRis, splitAuthorName } from '../importService';
import { toBibTeX, toRis } from '../citationFormats';

const BIB = `
% a comment that must be ignored
@article{yilmaz2021,
  author  = {Yılmaz, Ahmet and Kaya, Elif},
  title   = {A Study of {Logic} \\& Reason},
  journal = {Felsefe Dergisi},
  year    = {2021},
  volume  = {12},
  number  = {3},
  pages   = {45--67},
  doi     = {10.1234/abc.5678}
}

@book{kant1781,
  author    = {Kant, Immanuel},
  title     = {Critique of Pure Reason},
  publisher = {Cambridge Press},
  year      = {1781},
  isbn      = {9780521}
}
`;

const RIS = `TY  - JOUR
AU  - Yılmaz, Ahmet
AU  - Kaya, Elif
TI  - Bir Çalışma
JO  - Felsefe Dergisi
VL  - 12
IS  - 3
SP  - 45
EP  - 67
PY  - 2021
DO  - 10.1234/abc.5678
ER  -

TY  - BOOK
AU  - Kant, Immanuel
TI  - Saf Aklın Eleştirisi
PB  - Cambridge Press
PY  - 1781
SN  - 9780521
ER  -
`;

describe('splitAuthorName', () => {
    it('splits "Family, Given"', () => {
        expect(splitAuthorName('Yılmaz, Ahmet')).toEqual({ family: 'Yılmaz', given: 'Ahmet' });
    });

    it('splits "Given Family" by taking the last token as the family name', () => {
        expect(splitAuthorName('Immanuel Kant')).toEqual({ family: 'Kant', given: 'Immanuel' });
    });

    it('returns null for empty input', () => {
        expect(splitAuthorName('   ')).toBeNull();
    });
});

describe('latexToText', () => {
    it('unwraps accents and escaped punctuation', () => {
        expect(latexToText('{\\"O}zel {\\c{C}}al{\\i}{\\c{s}}ma & Felsefe')).toBe('Özel Çalışma & Felsefe');
    });

    it('strips braces and math mode', () => {
        expect(latexToText('{Deep} $x^2$ Learning')).toBe('Deep x^2 Learning');
    });

    it('drops formatting macros but keeps their argument', () => {
        expect(latexToText('\\textbf{Bold} and \\emph{italic}')).toBe('Bold and italic');
    });
});

describe('parseBibTeX', () => {
    const records = parseBibTeX(BIB);

    it('reads every entry and maps entry types', () => {
        expect(records).toHaveLength(2);
        expect(records[0].kind).toBe('article');
        expect(records[1].kind).toBe('book');
    });

    it('keeps the cite key as the source id', () => {
        expect(records[0].sourceId).toBe('bib:yilmaz2021');
        expect(records[1].sourceId).toBe('bib:kant1781');
    });

    it('splits authors on "and" and honours brace-protected commas', () => {
        expect(records[0].authors).toEqual([
            { family: 'Yılmaz', given: 'Ahmet' },
            { family: 'Kaya', given: 'Elif' },
        ]);
    });

    it('maps journal metadata and normalises page ranges', () => {
        expect(records[0]).toMatchObject({
            container: 'Felsefe Dergisi',
            volume: '12',
            issue: '3',
            year: '2021',
            doi: '10.1234/abc.5678',
        });
        // BibTeX writes "45--67"; the rest of the app works with "45-67".
        expect(records[0].pages).toBe('45-67');
    });

    it('cleans LaTeX out of the title', () => {
        expect(records[0].title).toBe('A Study of Logic & Reason');
    });

    it('reads publisher and isbn for books', () => {
        expect(records[1]).toMatchObject({ publisher: 'Cambridge Press', isbn: '9780521', year: '1781' });
    });

    it('skips entries that carry neither a title nor an author', () => {
        expect(parseBibTeX('@misc{empty}')) .toHaveLength(0);
    });

    it('tolerates parenthesis-delimited entries and quoted values', () => {
        const records = parseBibTeX('@article(key, title = "Quoted Title", year = 1999)');
        expect(records[0]).toMatchObject({ title: 'Quoted Title', year: '1999' });
    });

    it('ignores comment lines', () => {
        const text = '@article{a, title = {Visible}}\n% @article{b, title = {Hidden}}';
        const records = parseBibTeX(text);
        expect(records).toHaveLength(1);
        expect(records[0].title).toBe('Visible');
    });
});

describe('parseRis', () => {
    const records = parseRis(RIS);

    it('splits records on ER and maps reference types', () => {
        expect(records).toHaveLength(2);
        expect(records[0].kind).toBe('article');
        expect(records[1].kind).toBe('book');
    });

    it('accumulates repeated AU tags', () => {
        expect(records[0].authors).toEqual([
            { family: 'Yılmaz', given: 'Ahmet' },
            { family: 'Kaya', given: 'Elif' },
        ]);
    });

    it('builds a page range from SP and EP', () => {
        expect(records[0].pages).toBe('45-67');
    });

    it('reads the remaining metadata', () => {
        expect(records[0]).toMatchObject({
            title: 'Bir Çalışma',
            container: 'Felsefe Dergisi',
            volume: '12',
            issue: '3',
            year: '2021',
            doi: '10.1234/abc.5678',
        });
        expect(records[1]).toMatchObject({ publisher: 'Cambridge Press', isbn: '9780521' });
    });

    it('falls back to the article type for unknown TY values', () => {
        expect(parseRis('TY  - CPAPER\nTI  - X\nER  - ')[0].kind).toBe('article');
    });

    it('returns nothing for text without a TY line', () => {
        expect(parseRis('this is not a ris file')).toHaveLength(0);
    });
});

describe('parseCitationFile', () => {
    it('dispatches on the file extension', () => {
        expect(parseCitationFile('refs.bib', BIB)).toHaveLength(2);
        expect(parseCitationFile('refs.ris', RIS)).toHaveLength(2);
    });

    it('sniffs the content when the extension is unknown', () => {
        expect(parseCitationFile('refs.txt', BIB)).toHaveLength(2);
        expect(parseCitationFile('refs.txt', RIS)).toHaveLength(2);
    });

    it('returns an empty list for unrelated content', () => {
        expect(parseCitationFile('notes.txt', 'just some prose')).toHaveLength(0);
    });
});

describe('BibLaTeX / CSL fields', () => {
    it('keeps urldate, langid, shorttitle, date and eventdate on import', () => {
        const text = `
@article*?no
@book{kant1781,
  author    = {Kant, Immanuel},
  title     = {Critique of Pure Reason},
  publisher = {Cambridge Press},
  date      = {1781-03-14},
  eventdate = {1780-09-01},
  urldate   = {2026-01-15},
  langid    = {english},
  shorttitle = {Critique},
  isbn      = {9780521}
}`;
        const [record] = parseBibTeX(text);
        expect(record).toMatchObject({
            date: '1781-03-14',
            eventDate: '1780-09-01',
            urlDate: '2026-01-15',
            language: 'english',
            shortTitle: 'Critique',
        });
        // The year is still derived from the full date.
        expect(record.year).toBe('1781');
    });

    it('keeps a full date while still deriving the year', () => {
        const [record] = parseBibTeX(BIB.replace('year    = {2021},', 'date     = {2021-05-03},'));
        expect(record.date).toBe('2021-05-03');
        expect(record.year).toBe('2021');
    });

    it('reads the RIS equivalents (LA, Y2, DA)', () => {
        const [record] = parseRis(`TY  - JOUR\nTI  - X\nLA  - turkish\nY2  - 2026-02-02\nDA  - 2021-05-03/\nER  - \n`);
        expect(record).toMatchObject({ language: 'turkish', urlDate: '2026-02-02' });
        expect(record.date).toBe('2021-05-03/');
    });

    it('survives an import -> export -> import round trip', () => {
        const source = parseBibTeX(BIB)[0];
        const again = parseBibTeX(toBibTeX(source))[0];
        expect(again.title).toBe(source.title);
        expect(again.pages).toBe(source.pages);
        expect(again.doi).toBe(source.doi);
        expect(again.issue).toBe(source.issue);
    });

    it('re-emits a normalised page range in the BibTeX convention', () => {
        expect(toBibTeX(parseBibTeX(BIB)[0])).toContain('pages = {45--67}');
    });
});

describe('export -> import round trip', () => {
    it('re-reads our own RIS output', () => {
        const original = parseRis(toRis(parseBibTeX(BIB)[0]))[0];
        expect(original.title).toBe('A Study of Logic & Reason');
        expect(original.authors).toHaveLength(2);
        expect(original.pages).toBe('45-67');
    });
});
