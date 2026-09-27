import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { UNIVERSITY_PRESETS, findUniversityPreset } from '../constants/universityPresets';

/**
 * html2canvas — and therefore html2pdf.js — cannot parse CSS Color 4
 * `oklch()`, which is what Tailwind v4 emits for its default palette. The app
 * works around it by redeclaring every shade it uses as sRGB hex in the
 * `@theme` block of `index.css`. This suite is the guard that keeps that
 * workaround honest: reach for a new `bg-`, `text-` or `border-` shade and
 * this fails instead of the PDF export failing at runtime.
 */

const here = dirname(fileURLToPath(import.meta.url));
const srcRoot = join(here, '..');
const css = readFileSync(join(srcRoot, 'index.css'), 'utf8');

const COLOR_UTILITIES = [
    'accent', 'bg', 'border', 'caret', 'decoration', 'divide', 'fill', 'from',
    'outline', 'ring', 'shadow', 'stroke', 'text', 'to', 'via',
].join('|');

const PALETTE_FAMILIES = [
    'slate', 'gray', 'zinc', 'neutral', 'stone', 'red', 'orange', 'amber',
    'yellow', 'lime', 'green', 'emerald', 'teal', 'cyan', 'sky', 'blue',
    'indigo', 'violet', 'purple', 'fuchsia', 'pink', 'rose',
].join('|');

const usedShade = new RegExp(
    String.raw`(?:${COLOR_UTILITIES})-(${PALETTE_FAMILIES})-(\d{2,3})(?!\d)`,
    'g',
);

const walk = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = join(dir, entry.name);
        if (entry.isDirectory()) return walk(full);
        return /\.(ts|tsx)$/.test(entry.name) && !entry.name.includes('.test.') ? [full] : [];
    });

/** `--color-<family>-<shade>: <value>` pairs declared inside `@theme { }`. */
const themeShades = (): Map<string, string> => {
    const block = css.match(/@theme\s*\{([\s\S]*?)\n\}/)?.[1] ?? '';
    const shades = new Map<string, string>();
    for (const [, name, value] of block.matchAll(/--color-([\w-]+)\s*:\s*([^;]+);/g)) {
        shades.set(name, value.trim());
    }
    return shades;
};

describe('Tailwind palette stays html2canvas compatible', () => {
    it('declares no oklch() colour in @theme', () => {
        const offenders = [...themeShades()].filter(([, value]) => value.includes('oklch'));
        expect(offenders.map(([name]) => name)).toEqual([]);
    });

    it('declares every colour shade used in src/ as sRGB', () => {
        const declared = themeShades();
        const missing: string[] = [];

        for (const file of walk(srcRoot)) {
            const source = readFileSync(file, 'utf8');
            for (const [, family, shade] of source.matchAll(usedShade)) {
                const name = `${family}-${shade}`;
                if (!declared.has(name)) missing.push(`${name} (${file})`);
            }
        }

        expect([...new Set(missing)]).toEqual([]);
    });

    it('keeps every printed page pinned to literal colours and A4 geometry', () => {
        expect(css).toMatch(/\.ah-page\s*\{[^}]*width:\s*210mm/);
        expect(css).toMatch(/\.ah-page\s*\{[^}]*height:\s*1122px/);
        expect(css).toMatch(/\.ah-page,\s*\n\.ah-page \*/);
        expect(css).not.toMatch(/#[0-9a-f]*\s*oklch/i);
    });
});

describe('university presets', () => {
    it('exposes unique ids and resolvable entries', () => {
        const ids = UNIVERSITY_PRESETS.map((preset) => preset.id);
        expect(new Set(ids).size).toBe(ids.length);
        for (const id of ids) {
            expect(findUniversityPreset(id)?.id).toBe(id);
        }
        expect(findUniversityPreset('nope')).toBeUndefined();
    });

    it('uses official uppercase names and cities', () => {
        for (const preset of UNIVERSITY_PRESETS) {
            expect(preset.headerLine2).toBe(preset.headerLine2.toLocaleUpperCase('tr'));
            expect(preset.city).toBe(preset.city.toLocaleUpperCase('tr'));
        }
    });

    it('includes the universities promised by the roadmap', () => {
        const names = UNIVERSITY_PRESETS.map((preset) => preset.headerLine2);
        expect(names).toContain('ORTA DOĞU TEKNİK ÜNİVERSİTESİ');
        expect(names).toContain('İSTANBUL TEKNİK ÜNİVERSİTESİ');
        expect(names).toContain('BOĞAZİÇİ ÜNİVERSİTESİ');
        expect(names).toContain('MARMARA ÜNİVERSİTESİ');
    });
});
