import { describe, it, expect } from 'vitest';

import { parseReference, parseReferenceList, splitReferenceList } from '../referenceParser';

const APA = `References

Yılmaz, A., & Kaya, E. (2021). A study of logic. Felsefe Dergisi, 12(3), 45-67. https://doi.org/10.1234/abc.5678
Kant, I. (1781). Saf aklın eleştirisi. Cambridge Press.
Lee, R., & Chen, M. (2019). Topology and sets. Journal of Logic, 8(2), 101-120. https://doi.org/10.5678/def.9012
`;

const IEEE = `References

[1] A. Yılmaz and E. Kaya, "A study of logic," Felsefe Dergisi, vol. 12, no. 3, pp. 45-67, 2021.
[2] I. Kant, Critique of pure reason. Cambridge Press, 1781.
`;

const GBT = `参考文献

[1] YILMAZ A, KAYA E. A study of logic[J]. Felsefe Dergisi, 2021, 12(3): 45-67.
[2] KANT I. Saf aklın eleştirisi[M]. Cambridge: Cambridge Press, 1781.
`;

describe('splitReferenceList', () => {
    it('starts after a heading', () => {
        const { startedAt, entries } = splitReferenceList(APA);
        expect(startedAt).toBe(0);
        expect(entries).toHaveLength(3);
    });

    it('finds a Turkish heading', () => {
        expect(splitReferenceList(GBT).entries).toHaveLength(2);
    });

    it('works without a heading by grouping on the numbers', () => {
        const { entries } = splitReferenceList(
            '1. Yilmaz, A. (2021). Bir mantik çalismasi. Dergi, 3, 1-9.\n2. Kaya, E. (2019). Başka bir çalışma. Dergi, 4, 2-8.',
        );
        expect(entries).toHaveLength(2);
    });

    it('ignores the preamble before the heading', () => {
        const text = `Bu çalışmanın giriş bölümü çok uzun.\n\nReferences\n\n[1] A. Yilmaz, "Title," Journal, 2021.`;
        const { entries } = splitReferenceList(text);
        expect(entries).toHaveLength(1);
        expect(entries[0]).not.toContain('giriş');
    });

    it('drops fragments that are too short to be references', () => {
        expect(splitReferenceList('References\n\nok').entries).toHaveLength(0);
    });

    it('recovers the records when the line breaks were lost', () => {
        // What pdf.js hands back: one run, with the separators reduced to spaces.
        const flattened = APA.replace(/\n/g, ' ');
        const { entries } = splitReferenceList(flattened);
        expect(entries).toHaveLength(3);
    });

    it('cannot split a record boundary that has no separator at all', () => {
        // A DOI that runs straight into the next surname leaves nothing to
        // split on, so those two entries stay joined. The library still gets a
        // usable record rather than a dropped one.
        const glued = APA.replace(/\n/g, '');
        expect(splitReferenceList(glued).entries.length).toBeLessThan(3);
        expect(splitReferenceList(glued).entries.length).toBeGreaterThan(0);
    });

    it('ignores a run of text that carries no reference at all', () => {
        expect(splitReferenceList('Sadece bir giriş cümlesi.').entries).toHaveLength(0);
    });

    it('does not over-split a single long record', () => {
        const one = 'Kant, I. (1781). Saf aklinin elestirisi. Cambridge Press. ISBN 9780521000000';
        expect(splitReferenceList(one).entries).toHaveLength(1);
    });
});

describe('parseReferenceList', () => {
    it('reads an APA list', () => {
        const [first, second, third] = parseReferenceList(APA);
        expect(first).toMatchObject({
            kind: 'article',
            title: 'A study of logic',
            year: '2021',
            container: 'Felsefe Dergisi',
            volume: '12',
            issue: '3',
            pages: '45-67',
            doi: '10.1234/abc.5678',
        });
        expect(first.authors).toEqual([
            { family: 'Yılmaz', given: 'A.' },
            { family: 'Kaya', given: 'E.' },
        ]);
        expect(second).toMatchObject({ title: 'Saf aklın eleştirisi', year: '1781' });
        expect(third.doi).toBe('10.5678/def.9012');
    });

    it('reads an IEEE list', () => {
        const [first, second] = parseReferenceList(IEEE);
        expect(first).toMatchObject({ title: 'A study of logic', year: '2021', volume: '12', issue: '3', pages: '45-67' });
        expect(first.authors.map((a) => a.family)).toEqual(['Yılmaz', 'Kaya']);
        expect(second).toMatchObject({ title: 'Critique of pure reason', year: '1781' });
    });

    it('reads a GB/T 7714 list and its document-type markers', () => {
        const [article, book] = parseReferenceList(GBT);
        expect(article).toMatchObject({ kind: 'article', title: 'A study of logic', year: '2021', volume: '12', pages: '45-67' });
        expect(article.authors[0]).toEqual({ family: 'YILMAZ', given: 'A' });
        expect(book).toMatchObject({ kind: 'book', title: 'Saf aklın eleştirisi', year: '1781' });
    });

    it('produces a title for an entry it cannot decompose', () => {
        const [record] = parseReferenceList(
            'References\n\nYazımı bozuk, 1999 tarihli tek bir kaynak.',
        );
        expect(record.title.length).toBeGreaterThan(0);
        expect(record.sourceId).toBe('scan:1');
    });

    it('numbers the records in order', () => {
        expect(parseReferenceList(APA).map((r) => r.sourceId)).toEqual(['scan:1', 'scan:2', 'scan:3']);
    });

    it('handles an empty list', () => {
        expect(parseReferenceList('')).toEqual([]);
        expect(parseReferenceList('References\n')).toEqual([]);
    });
});

describe('parseReference', () => {
    it('picks up a DOI and builds the URL', () => {
        const record = parseReference('A. Yilmaz, "Title," Journal, 2021. https://doi.org/10.1234/abc');
        expect(record.doi).toBe('10.1234/abc');
        expect(record.url).toBe('https://doi.org/10.1234/abc');
    });

    it('picks up an ISBN', () => {
        expect(parseReference('Kant, I. (1781). Saf aklın eleştirisi. Cambridge. 978-0-521-00000-0').isbn).toBe(
            '978-0-521-00000-0',
        );
    });

    it('strips the italic markers of a pasted list', () => {
        const record = parseReference('Yılmaz, A. (2021) Title, *Felsefe Dergisi*, 12(3), 45-67.');
        expect(record.title).not.toContain('*');
        expect(record.container).toBe('Felsefe Dergisi');
    });

    it('strips a leading list marker', () => {
        expect(parseReference('[7] KANT I. Title[M]. Press, 1999.').title).toBe('Title');
    });

    it('falls back to et al.', () => {
        const record = parseReference('Yılmaz, A., Kaya, E., ve Demir, F. (2021). Title. Journal, 3, 1-9.');
        expect(record.authors).toEqual([{ family: 'Yılmaz', given: 'A.' }]);
    });

    it('never returns an empty title', () => {
        for (const entry of [
            'Yılmaz, A. (2021). *Felsefe Dergisi*, 12(3), 45-67.',
            '[1] A. Yılmaz, "Felsefe Dergisi," vol. 12, 2021.',
        ]) {
            expect(parseReference(entry).title.length).toBeGreaterThan(0);
        }
    });
});
