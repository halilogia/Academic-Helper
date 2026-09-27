import { describe, it, expect } from 'vitest';

import { AbstractPage, CitationRecord, FormData, TocPage, Workspace } from '../../types';
import {
    abstractPageLatex,
    applyCiteKeys,
    bibliographyLatex,
    coverPageLatex,
    LATEX_FILE_NAME,
    libraryCiteKeys,
    REFERENCES_BIB_FILE,
    referencesLatex,
    tocPageLatex,
    workspaceToLatex,
} from '../latexExport';

const form: FormData = {
    headerLine1: 'T.C.',
    headerLine2: 'BİLECİK ŞEYH EDEBALİ ÜNİVERSİTESİ',
    headerLine3: 'LİSANSÜSTÜ EĞİTİM ENSTİTÜSÜ',
    subject: 'Felsefe ve Din Bilimleri & Topoloji',
    assignmentType: "Master's Thesis",
    studentName: 'Deniz Kaya',
    studentNumber: '20230001',
    advisorLabel: 'Doç. Dr.',
    advisorName: 'Elif Yılmaz',
    city: 'BİLECİK',
    year: '2026',
};

const abstractPage: AbstractPage = {
    enabled: true,
    title: 'Özet',
    body: 'Bu çalışma kümeler ve topoloji arasındaki ilişkiyi inceler. 100% özgün bir metindir.',
    keywords: 'küme, topoloji, mantık',
};

const tocPage: TocPage = {
    enabled: true,
    title: 'İçindekiler',
    items: [
        { id: 'a', title: 'Giriş', page: '1' },
        { id: 'b', title: 'Kümeler', page: '4' },
    ],
};

const records: CitationRecord[] = [
    {
        kind: 'article',
        authors: [{ family: 'Yılmaz', given: 'Ahmet' }, { family: 'Kaya', given: 'Elif' }],
        year: '2021',
        title: 'A Study of Logic',
        container: 'Felsefe Dergisi',
        volume: '12',
        pages: '45-67',
        doi: '10.1234/abc.5678',
        sourceId: '10.1234/abc.5678',
    },
];

describe('coverPageLatex', () => {
    it('emits a titlepage block with the 16/14/12pt hierarchy', () => {
        const out = coverPageLatex(form);
        expect(out.startsWith('\\begin{titlepage}')).toBe(true);
        expect(out).toContain('\\fontsize{16}{20}');
        expect(out).toContain('\\fontsize{14}{18}');
        expect(out).toContain('\\fontsize{12}{16}');
        expect(out.trimEnd().endsWith('\\end{titlepage}')).toBe(true);
    });

    it('writes Turkish letters as LaTeX macros', () => {
        const out = coverPageLatex(form);
        expect(out).toContain(String.raw`B\.{I}LEC\.{I}K \c{S}EYH EDEBAL\.{I}`);
        expect(out).toContain(String.raw`\"{U}N\.{I}VERS\.{I}TES\.{I}`);
        expect(out).toContain(String.raw`E\u{G}\.{I}T\.{I}M`);
        expect(out).toContain(String.raw`Do\c{c}. Dr.: Elif Y\i{}lmaz`);
    });

    it('escapes LaTeX specials', () => {
        const out = coverPageLatex({ ...form, subject: 'A & B #1 100% $x_y$' });
        expect(out).toContain('A \\& B \\#1 100\\% \\$x\\_y\\$');
    });
});

describe('abstractPageLatex', () => {
    it('returns null while the page is disabled', () => {
        expect(abstractPageLatex({ ...abstractPage, enabled: false })).toBeNull();
    });

    it('emits an unnumbered section and the keyword line', () => {
        const out = abstractPageLatex(abstractPage);
        expect(out).toContain(String.raw`\section*{\"{O}zet}`);
        expect(out).toContain(String.raw`\noindent\textbf{Keywords}: k\"{u}me, topoloji, mant\i{}k`);
        expect(out).toContain(String.raw`100\% \"{o}zg\"{u}n`);
    });

    it('omits the keyword line when there are no keywords', () => {
        expect(abstractPageLatex({ ...abstractPage, keywords: '  ' })).not.toContain('Keywords');
    });

    it('wraps long lines so the paragraph stays readable', () => {
        const long = 'word '.repeat(60).trim();
        const out = abstractPageLatex({ ...abstractPage, body: long, keywords: '' }) ?? '';
        expect(out.split('\n').length).toBeGreaterThan(1);
    });
});

describe('tocPageLatex', () => {
    it('returns null while the page is disabled', () => {
        expect(tocPageLatex({ ...tocPage, enabled: false })).toBeNull();
    });

    it('dotfills every titled entry to its page number', () => {
        const out = tocPageLatex(tocPage) ?? '';
        expect(out).toContain(String.raw`\section*{\.{I}\c{c}indekiler}`);
        expect(out).toContain(String.raw`Giri\c{s} \dotfill 1`);
        expect(out).toContain(String.raw`K\"{u}meler \dotfill 4`);
    });

    it('skips entries without a title and marks an empty list', () => {
        expect(tocPageLatex({ ...tocPage, items: [{ id: 'x', title: '  ', page: '9' }] })).toContain('(empty)');
    });
});

describe('bibliographyLatex', () => {
    it('emits one bibitem per record, keyed by a LaTeX-safe citation key', () => {
        const out = bibliographyLatex(records, 'ieee');
        expect(out).toContain('\\bibitem{ylmaz2021study}');
        expect(out).toContain('Y\\i{}lmaz, Ahmet');
        // The author name must not be repeated as a separate label.
        expect(out).not.toContain('Y\\i{}lmaz Y\\i{}lmaz');
    });

    it('does not double the comma between the year and the page range', () => {
        expect(bibliographyLatex(records, 'apa7')).toContain('2021, 45--67');
    });

    it('links the DOI when there is one', () => {
        expect(bibliographyLatex(records, 'apa7')).toContain('\\href{https://doi.org/10.1234/abc.5678}');
    });

    it('returns null for an empty or untitled library', () => {
        expect(bibliographyLatex([], 'ieee')).toBeNull();
        expect(bibliographyLatex([{ ...records[0], title: '  ' }], 'ieee')).toBeNull();
    });
});

describe('applyCiteKeys', () => {
    const keys = ['ylmaz2021study', 'kant1781critique'];

    it('replaces every accepted spelling', () => {
        expect(applyCiteKeys('a [@ylmaz2021study] b @kant1781critique c [ylmaz2021study]', keys)).toBe(
            'a \\cite{ylmaz2021study} b \\cite{kant1781critique} c \\cite{ylmaz2021study}',
        );
    });

    it('leaves text that only looks like a key alone', () => {
        expect(applyCiteKeys('see [bilgi] and @unknown and [@nope]', keys)).toBe('see [bilgi] and @unknown and [@nope]');
    });

    it('is a no-op without a library', () => {
        expect(applyCiteKeys('[@ylmaz2021study]', [])).toBe('[@ylmaz2021study]');
    });

    it('prefers the longer key when one is a prefix of another', () => {
        expect(applyCiteKeys('[@kant1781critique]', ['kant1781', 'kant1781critique'])).toBe('\\cite{kant1781critique}');
    });
});

describe('bibliography as a companion .bib file', () => {
    const options = { form, abstractPage, tocPage, records, style: 'apa7' as const };

    it('replaces thebibliography with a \\bibliography call', () => {
        const out = workspaceToLatex({ ...options, bibliography: 'file' });
        expect(out).toContain('\\bibliographystyle{plainnat}');
        expect(out).toContain('\\bibliography{references}');
        expect(out).not.toContain('thebibliography');
        expect(out).not.toContain('\\bibitem');
    });

    it('uses the IEEE bibliographystyle for IEEE', () => {
        expect(workspaceToLatex({ ...options, style: 'ieee', bibliography: 'file' })).toContain('\\bibliographystyle{iee}');
    });

    it('lists the keys in a comment so the user can find them', () => {
        expect(workspaceToLatex({ ...options, bibliography: 'file' })).toContain('% Citation keys: ylmaz2021study');
    });

    it('emits a companion .bib with the same keys', () => {
        const bib = referencesLatex(records);
        expect(bib).toContain(`@article{${libraryCiteKeys(records)[0]},`);
        expect(bib).toContain('doi = {10.1234/abc.5678}');
    });

    it('names the companion file references.bib', () => {
        expect(REFERENCES_BIB_FILE).toBe('references.bib');
        expect(workspaceToLatex({ ...options, bibliography: 'file' })).toContain('\\bibliography{references}');
    });

    it('returns null when the library is empty', () => {
        expect(referencesLatex([])).toBeNull();
        expect(referencesLatex([{ ...records[0], title: '  ' }])).toBeNull();
    });

    it('does not load the citation package when there is nothing to cite', () => {
        const out = workspaceToLatex({ ...options, records: [] });
        expect(out).not.toContain('natbib');
        expect(out).not.toContain('\\bibliography');
    });
});

describe('cite substitution in the document', () => {
    const options = { form, abstractPage, tocPage, records, style: 'apa7' as const };

    it('turns a key written in the abstract into \\cite', () => {
        const out = workspaceToLatex({
            ...options,
            abstractPage: { ...abstractPage, body: 'Bir çalışma [@ylmaz2021study].' },
        });
        expect(out).toContain('\\cite{ylmaz2021study}');
    });

    it('keeps the LaTeX specials of the surrounding text intact', () => {
        const out = workspaceToLatex({
            ...options,
            abstractPage: { ...abstractPage, body: '50% & bir artı [@ylmaz2021study] eşittir', keywords: '' },
        });
        expect(out).toContain('50\\% \\& bir art\\i{} \\cite{ylmaz2021study}');
    });

    it('exposes the keys of the usable records', () => {
        expect(libraryCiteKeys(records)).toEqual(['ylmaz2021study']);
        expect(libraryCiteKeys([...records, { ...records[0], title: '' }])).toEqual(['ylmaz2021study']);
    });
});

describe('workspaceToLatex', () => {
    const options = { form, abstractPage, tocPage, records, style: 'apa7' as const };

    it('produces a compilable document skeleton', () => {
        const out = workspaceToLatex(options);
        expect(out).toContain('\\documentclass[12pt,a4paper]{article}');
        expect(out).toContain('\\usepackage{newtxtext}');
        expect(out).toContain('\\usepackage[top=3cm,bottom=3cm,left=2.5cm,right=2.5cm]{geometry}');
        expect(out.startsWith('% Generated by Academic Helper')).toBe(true);
        expect(out.trimEnd().endsWith('\\end{document}')).toBe(true);
    });

    it('separates every enabled page with a page break', () => {
        // cover + abstract + toc + bibliography = four blocks, three breaks
        const out = workspaceToLatex(options);
        expect(out.match(/\\newpage/g)).toHaveLength(3);
    });

    it('omits disabled pages and their page breaks', () => {
        const out = workspaceToLatex({
            ...options,
            abstractPage: { ...abstractPage, enabled: false },
            tocPage: { ...tocPage, enabled: false },
            records: [],
        });
        expect(out).not.toContain('\\section*');
        expect(out).not.toContain('thebibliography');
        expect(out.match(/\\newpage/g) ?? []).toHaveLength(0);
    });

    it('puts the subject in a centred heading when a title is given', () => {
        expect(workspaceToLatex({ ...options, title: 'Felsefe' })).toContain('{\\large\\bfseries Felsefe}');
    });

    it('exports with a stable file name', () => {
        expect(LATEX_FILE_NAME).toBe('academic-helper.tex');
    });
});

describe('workspace shape', () => {
    it('is what the sync service serialises', () => {
        const workspace: Workspace = {
            version: 1,
            lang: 'tr',
            theme: 'light',
            form,
            abstractPage,
            tocPage,
            templates: [],
            citations: records,
        };
        expect(JSON.parse(JSON.stringify(workspace)).version).toBe(1);
    });
});
