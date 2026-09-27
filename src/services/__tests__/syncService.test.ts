import { describe, it, expect } from 'vitest';

import { Template, Workspace } from '../../types';
import {
    decodeShareLink,
    deserializeWorkspace,
    encodeShareLink,
    isEmbeddedImage,
    serializeWorkspace,
    SHARE_LINK_PREFIX,
    stripTemplateLogos,
    workspaceFileName,
} from '../syncService';

const form = {
    headerLine1: 'T.C.',
    headerLine2: 'ORTA DOĞU TEKNİK ÜNİVERSİTESİ',
    headerLine3: 'MİMARLIK FAKÜLTESİ',
    subject: 'Felsefe ve Din Bilimleri',
    assignmentType: 'Yüksek Lisans Ödevi',
    studentName: 'Deniz Kaya',
    studentNumber: '20230001',
    advisorLabel: 'Doç. Dr.',
    advisorName: 'Elif Yılmaz',
    city: 'ANKARA',
    year: '2026',
};

const template = (logo: string): Template => ({ id: 1, name: 'Midterm', data: form, logo });

const workspace = (): Workspace => ({
    version: 1,
    lang: 'tr',
    theme: 'dark',
    form,
    abstractPage: { enabled: true, title: 'Özet', body: 'Gövde', keywords: 'anahtar' },
    tocPage: { enabled: true, title: 'İçindekiler', items: [{ id: 'a', title: 'Giriş', page: '1' }] },
    templates: [template('https://example.test/logo.png')],
    citations: [],
});

const LOGO = 'data:image/png;base64,iVBORw0KGgo=';

describe('serializeWorkspace / deserializeWorkspace', () => {
    it('round-trips a snapshot', () => {
        const restored = deserializeWorkspace(serializeWorkspace(workspace()));
        expect(restored?.form).toEqual(form);
        expect(restored?.lang).toBe('tr');
        expect(restored?.abstractPage?.body).toBe('Gövde');
        expect(restored?.tocPage?.items).toHaveLength(1);
    });

    it('rejects text that is not JSON', () => {
        expect(deserializeWorkspace('not json')).toBeNull();
        expect(deserializeWorkspace('42')).toBeNull();
    });

    it('rejects JSON that is not a snapshot', () => {
        expect(deserializeWorkspace('{"hello":"world"}')).toBeNull();
        expect(deserializeWorkspace('{"version":99,"form":{}}')).toBeNull();
    });

    it('accepts a bare array of templates', () => {
        const restored = deserializeWorkspace(JSON.stringify([template('https://example.test/l.png')]));
        expect(restored?.templates).toHaveLength(1);
    });

    it('fills the gaps of a partial snapshot instead of failing', () => {
        const restored = deserializeWorkspace(JSON.stringify({ form: { city: 'İZMİR' } }));
        expect(restored?.form).toEqual({ city: 'İZMİR' });
        expect(restored?.templates).toEqual([]);
        expect(restored?.citations).toEqual([]);
    });

    it('ignores an unknown language value', () => {
        expect(deserializeWorkspace(JSON.stringify({ form: {}, lang: 'de' }))?.lang).toBeUndefined();
    });

    it('carries the document language separately from the interface language', () => {
        const snapshot = deserializeWorkspace(
            JSON.stringify({ form: {}, lang: 'tr', contentLanguage: 'en' }),
        );
        expect(snapshot?.lang).toBe('tr');
        expect(snapshot?.contentLanguage).toBe('en');
    });

    it('ignores an unknown document language', () => {
        expect(deserializeWorkspace(JSON.stringify({ form: {}, contentLanguage: 'fr' }))?.contentLanguage)
            .toBeUndefined();
    });
});

describe('stripTemplateLogos', () => {
    it('removes embedded images and counts them', () => {
        const { templates, dropped } = stripTemplateLogos([template(LOGO), template('https://x.test/a.png')]);
        expect(templates[0].logo).toBe('');
        expect(templates[1].logo).toBe('https://x.test/a.png');
        expect(dropped).toBe(1);
    });

    it('recognises data URLs', () => {
        expect(isEmbeddedImage(LOGO)).toBe(true);
        expect(isEmbeddedImage('https://x.test/a.png')).toBe(false);
    });
});

describe('share links', () => {
    it('round-trips through the URL fragment', () => {
        const { url, droppedImages } = encodeShareLink(workspace());
        expect(url.startsWith(SHARE_LINK_PREFIX)).toBe(true);
        expect(droppedImages).toBe(0);

        const decoded = decodeShareLink(url);
        expect(decoded?.form?.subject).toBe('Felsefe ve Din Bilimleri');
        expect(decoded?.lang).toBe('tr');
    });

    it('keeps unicode intact', () => {
        const decoded = decodeShareLink(encodeShareLink(workspace()).url);
        expect(decoded?.form?.headerLine2).toBe('ORTA DOĞU TEKNİK ÜNİVERSİTESİ');
        expect(decoded?.tocPage?.title).toBe('İçindekiler');
    });

    it('drops embedded logos and reports the count', () => {
        const snapshot = { ...workspace(), templates: [template(LOGO), template(LOGO)] };
        const { url, droppedImages } = encodeShareLink(snapshot);
        expect(droppedImages).toBe(2);
        expect(decodeShareLink(url)?.templates?.[0].logo).toBe('');
    });

    it('produces a fragment that is safe inside a URL', () => {
        const { url } = encodeShareLink(workspace());
        const payload = url.slice(SHARE_LINK_PREFIX.length);
        expect(payload).not.toMatch(/[+/=]/);
        expect(payload).toMatch(/^[A-Za-z0-9_-]+$/);
    });

    it('returns null for an empty or broken fragment', () => {
        expect(decodeShareLink('')).toBeNull();
        expect(decodeShareLink(SHARE_LINK_PREFIX)).toBeNull();
        expect(decodeShareLink(`${SHARE_LINK_PREFIX}!!!not-base64!!!`)).toBeNull();
    });

    it('accepts a bare payload without the prefix', () => {
        const { url } = encodeShareLink(workspace());
        expect(decodeShareLink(url.slice(SHARE_LINK_PREFIX.length))?.form?.year).toBe('2026');
    });
});

describe('workspaceFileName', () => {
    it('slugifies the subject', () => {
        expect(workspaceFileName({ subject: 'Felsefe ve Din Bilimleri' })).toBe('felsefe-ve-din-bilimleri.ahelper.json');
    });

    it('falls back when the subject has no usable characters', () => {
        expect(workspaceFileName({ subject: '***' })).toBe('cover.ahelper.json');
        expect(workspaceFileName({ subject: '' })).toBe('cover.ahelper.json');
    });
});
