import { describe, it, expect } from 'vitest';

import { AbstractPage, CitationRecord, FormData, TocPage } from '../../types';
import { workspaceToLatex } from '../latexExport';
import { babelLanguage, CONTENT_LANGUAGES, getInitialData } from '../../constants';

/**
 * The document language is independent of the interface language: it drives the
 * LaTeX `babel` package and the cover defaults, and travels in a snapshot.
 */

const form: FormData = {
    headerLine1: 'T.C.',
    headerLine2: 'ORTA DOĞU TEKNİK ÜNİVERSİTESİ',
    headerLine3: 'MİMARLIK FAKÜLTESİ',
    subject: 'Felsefe',
    assignmentType: 'Yüksek Lisans Ödevi',
    studentName: 'Deniz Kaya',
    studentNumber: '20230001',
    advisorLabel: 'Doç. Dr.',
    advisorName: 'Elif Yılmaz',
    city: 'ANKARA',
    year: '2026',
};

const abstractPage: AbstractPage = { enabled: false, title: 'Özet', body: '', keywords: '' };
const tocPage: TocPage = { enabled: false, title: 'İçindekiler', items: [] };
const records: CitationRecord[] = [];

describe('babelLanguage', () => {
    it('maps every registered content language', () => {
        expect(babelLanguage('tr')).toBe('turkish');
        expect(babelLanguage('en')).toBe('english');
    });

    it('registers exactly the two supported languages', () => {
        expect(CONTENT_LANGUAGES.map((entry) => entry.id)).toEqual(['tr', 'en']);
    });
});

describe('cover defaults follow the document language', () => {
    it('fills the Turkish placeholders for a Turkish document', () => {
        const data = getInitialData('tr');
        expect(data.headerLine2).toBe('BİLECİK ŞEYH EDEBALİ ÜNİVERSİTESİ');
        expect(data.city).toBe('BİLECİK');
        expect(data.assignmentType).toBe('Felsefe ve Din Bilimleri Yüksek Lisans Ödevi');
    });

    it('fills the English placeholders for an English document', () => {
        const data = getInitialData('en');
        expect(data.headerLine2).toBe('YOUR UNIVERSITY NAME');
        expect(data.city).toBe('CITY NAME');
        expect(data.assignmentType).toBe("Master's Thesis/Project Assignment");
    });
});

describe('LaTeX document language', () => {
    const options = { form, abstractPage, tocPage, records, style: 'apa7' as const };

    it('selects Turkish by default', () => {
        expect(workspaceToLatex(options)).toContain('\\selectlanguage{turkish}');
    });

    it('selects English for an English document', () => {
        expect(workspaceToLatex({ ...options, contentLanguage: 'en' })).toContain('\\selectlanguage{english}');
    });

    it('keeps the babel package so hyphenation follows the document language', () => {
        const out = workspaceToLatex({ ...options, contentLanguage: 'en' });
        expect(out).toContain('\\usepackage[turkish]{babel}');
        expect(out.indexOf('\\usepackage[turkish]{babel}')).toBeLessThan(out.indexOf('\\selectlanguage{english}'));
    });
});
