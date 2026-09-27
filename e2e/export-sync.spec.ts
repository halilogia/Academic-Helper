import { test, expect, Page } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { readFileSync } from 'node:fs';

const here = dirname(fileURLToPath(import.meta.url));
const BIB_FIXTURE = join(here, 'fixtures', 'refs.bib');

/**
 * Covers the "everything that leaves the browser" panel: the LaTeX source of the
 * document and the workspace snapshot used to carry a setup to another device.
 * The share-link round trip is driven through the UI so the encoding, the
 * fragment handling and the state restore are all exercised together.
 */
const open = async (page: Page, url = '/') => {
    await page.goto(url);
    await page.waitForSelector('#print-area');
};

const saveDownloadedText = async (page: Page, download: { suggestedFilename: () => string; saveAs: (p: string) => Promise<void> }, name: string) => {
    const filePath = join(test.info().outputPath(), name);
    await download.saveAs(filePath);
    return { fileName: download.suggestedFilename(), content: readFileSync(filePath, 'utf8') };
};

test.describe('LaTeX export', () => {
    test.beforeEach(async ({ page }) => {
        await open(page);
        await page.fill('input[name="subject"]', 'Felsefe ve Din Bilimleri');
        await page.fill('input[name="headerLine2"]', 'ORTA DOĞU TEKNİK ÜNİVERSİTESİ');
    });

    test('downloads a compilable document for the cover alone', async ({ page }) => {
        const downloadPromise = page.waitForEvent('download');
        await page.getByTestId('download-latex').click();
        const { fileName, content } = await saveDownloadedText(page, await downloadPromise, 'cover.tex');

        expect(fileName).toBe('academic-helper.tex');
        expect(content).toContain('\\documentclass[12pt,a4paper]{article}');
        expect(content).toContain('\\usepackage{newtxtext}');
        expect(content).toContain('\\begin{titlepage}');
        expect(content).toContain('ORTA DO\\u{G}U TEKN\\.{I}K \\"{U}N\\.{I}VERS\\.{I}TES\\.{I}');
        expect(content.trimEnd().endsWith('\\end{document}')).toBe(true);
    });

    test('adds the abstract, contents and bibliography when they are enabled', async ({ page }) => {
        await page.setInputFiles('[data-testid="citation-import-input"]', BIB_FIXTURE);
        await expect(page.locator('[data-testid="citation-import"] ol li')).toHaveCount(2);

        await page.getByLabel('Abstract page').check();
        await page.getByLabel('Abstract text').fill('Kümeler ve topoloji.');
        await page.getByLabel('Table of contents page').check();
        await page.getByTestId('toc-add').click();
        await page.getByLabel('Section title').first().fill('Giriş');
        await page.getByLabel('Page', { exact: true }).first().fill('1');

        const downloadPromise = page.waitForEvent('download');
        await page.getByTestId('download-latex').click();
        const { content } = await saveDownloadedText(page, await downloadPromise, 'full.tex');

        expect(content).toContain('\\section*{Abstract}');
        expect(content).toContain('\\section*{Contents}');
        expect(content).toContain('Giri\\c{s} \\dotfill 1');
        expect(content).toContain('\\begin{thebibliography}{99}');
        // cover + abstract + contents + bibliography
        expect(content.match(/\\newpage/g)).toHaveLength(3);
    });

    test('escapes LaTeX special characters coming from the form', async ({ page }) => {
        await page.fill('input[name="subject"]', 'A & B #1 100%');
        const downloadPromise = page.waitForEvent('download');
        await page.getByTestId('download-latex').click();
        const { content } = await saveDownloadedText(page, await downloadPromise, 'escaped.tex');

        expect(content).toContain('A \\& B \\#1 100\\%');
    });
});

test.describe('LaTeX citation keys', () => {
    test.beforeEach(async ({ page }) => {
        await open(page);
        await page.fill('input[name="subject"]', 'Felsefe ve Din Bilimleri');
        await page.setInputFiles('[data-testid="citation-import-input"]', BIB_FIXTURE);
        await expect(page.locator('[data-testid="citation-import"] ol li')).toHaveCount(2);
    });

    test('shows the keys of the imported library', async ({ page }) => {
        await expect(page.getByTestId('cite-keys')).toContainText('ylmaz2021study');
        await expect(page.getByTestId('cite-keys')).toContainText('kant1781critique');
    });

    test('turns a key written in the abstract into a \\cite command', async ({ page }) => {
        await page.getByLabel('Abstract page').check();
        await page.getByLabel('Abstract text').fill('Bir çalışma [@ylmaz2021study] ve [@kant1781critique].');
        await page.getByLabel('Keywords, comma separated').fill('mantık');

        const downloadPromise = page.waitForEvent('download');
        await page.getByTestId('download-latex').click();
        const { content } = await saveDownloadedText(page, await downloadPromise, 'cited.tex');

        expect(content).toContain('\\cite{ylmaz2021study}');
        expect(content).toContain('\\cite{kant1781critique}');
        expect(content).toContain('\\bibitem{ylmaz2021study}');
        expect(content).toContain('natbib');
    });

    test('leaves a bracketed aside that is not a key alone', async ({ page }) => {
        await page.getByLabel('Abstract page').check();
        await page.getByLabel('Abstract text').fill('Bkz. [dipnot] ve @bilinmeyen.');
        await page.getByLabel('Keywords, comma separated').fill('');

        const downloadPromise = page.waitForEvent('download');
        await page.getByTestId('download-latex').click();
        const { content } = await saveDownloadedText(page, await downloadPromise, 'aside.tex');

        expect(content).toContain('[dipnot]');
        expect(content).toContain('@bilinmeyen');
        expect(content).not.toContain('\\cite{');
    });

    test('switches the bibliography to a companion .bib file', async ({ page }) => {
        await page.getByTestId('bibliography-mode').selectOption('file');

        const texPromise = page.waitForEvent('download');
        await page.getByTestId('download-latex').click();
        const { content: tex } = await saveDownloadedText(page, await texPromise, 'with-bib.tex');

        expect(tex).toContain('\\bibliographystyle{plainnat}');
        expect(tex).toContain('\\bibliography{references}');
        expect(tex).not.toContain('thebibliography');

        const bibPromise = page.waitForEvent('download');
        await page.getByTestId('download-references-bib').click();
        const { fileName, content: bib } = await saveDownloadedText(page, await bibPromise, 'references.bib');

        expect(fileName).toBe('references.bib');
        expect(bib).toContain('@article{ylmaz2021study,');
        expect(bib).toContain('@book{kant1781critique,');
    });

    test('picks the IEEE bibliographystyle for the IEEE citation style', async ({ page }) => {
        await page.getByTestId('citation-style-select').selectOption('ieee');
        await page.getByTestId('bibliography-mode').selectOption('file');

        const downloadPromise = page.waitForEvent('download');
        await page.getByTestId('download-latex').click();
        const { content } = await saveDownloadedText(page, await downloadPromise, 'iee.tex');

        expect(content).toContain('\\bibliographystyle{iee}');
    });

    test('maps GB/T 7714 to the unsrt bibliography style', async ({ page }) => {
        await page.getByTestId('citation-style-select').selectOption('gb7714');
        await page.getByTestId('bibliography-mode').selectOption('file');

        const downloadPromise = page.waitForEvent('download');
        await page.getByTestId('download-latex').click();
        const { content } = await saveDownloadedText(page, await downloadPromise, 'gbt.tex');

        expect(content).toContain('\\bibliographystyle{unsrt}');
    });

    test('maps an author-date style to plainnat', async ({ page }) => {
        await page.getByTestId('citation-style-select').selectOption('turabian');
        await page.getByTestId('bibliography-mode').selectOption('file');

        const downloadPromise = page.waitForEvent('download');
        await page.getByTestId('download-latex').click();
        const { content } = await saveDownloadedText(page, await downloadPromise, 'natbib.tex');

        expect(content).toContain('\\bibliographystyle{plainnat}');
    });
});

test.describe('workspace sync', () => {
    test('exports the setup as a JSON snapshot', async ({ page }) => {
        await open(page);
        await page.fill('input[name="subject"]', 'Felsefe ve Din Bilimleri');
        await page.getByLabel('Abstract page').check();
        await page.getByLabel('Abstract text').fill('Gövde metni');

        const downloadPromise = page.waitForEvent('download');
        await page.getByTestId('export-workspace').click();
        const { fileName, content } = await saveDownloadedText(page, await downloadPromise, 'setup.json');

        expect(fileName).toBe('felsefe-ve-din-bilimleri.ahelper.json');

        const snapshot = JSON.parse(content);
        expect(snapshot.version).toBe(1);
        expect(snapshot.form.subject).toBe('Felsefe ve Din Bilimleri');
        expect(snapshot.abstractPage).toMatchObject({ enabled: true, body: 'Gövde metni' });
    });

    test('imports a snapshot into another device', async ({ page }) => {
        await open(page);
        await page.setInputFiles('[data-testid="workspace-import-input"]', {
            name: 'shared.ahelper.json',
            mimeType: 'application/json',
            buffer: Buffer.from(
                JSON.stringify({
                    version: 1,
                    lang: 'tr',
                    theme: 'light',
                    form: { subject: 'Paylaşılan Konu', city: 'İZMİR', year: '2030' },
                    abstractPage: { enabled: true, title: 'Özet', body: 'Paylaşılan gövde', keywords: '' },
                    tocPage: { enabled: false, title: 'İçindekiler', items: [] },
                    templates: [],
                    citations: [],
                }),
                'utf8',
            ),
        });

        await expect(page.locator('input[name="subject"]')).toHaveValue('Paylaşılan Konu');
        await expect(page.locator('input[name="city"]')).toHaveValue('İZMİR');
        await expect(page.getByTestId('print-page-abstract')).toContainText('Paylaşılan gövde');
    });

    test('reports a file it cannot read instead of clearing the form', async ({ page }) => {
        await open(page);
        await page.fill('input[name="subject"]', 'Koru beni');

        await page.setInputFiles('[data-testid="workspace-import-input"]', {
            name: 'broken.json',
            mimeType: 'application/json',
            buffer: Buffer.from('{"hello":"world"}'),
        });

        await expect(page.getByText('This link does not contain a readable setup.')).toBeVisible();
        await expect(page.locator('input[name="subject"]')).toHaveValue('Koru beni');
    });

    test('carries the setup through a share link', async ({ page, context }) => {
        await context.grantPermissions(['clipboard-read', 'clipboard-write']);
        await open(page);
        await page.fill('input[name="subject"]', 'Link ile gelen Konu');
        await page.fill('input[name="studentName"]', 'Deniz Kaya');
        await page.getByLabel('Abstract page').check();
        await page.getByLabel('Abstract text').fill('Linkle gelen gövde');

        await page.getByTestId('copy-share-link').click();
        const link = await page.evaluate(() => navigator.clipboard.readText());
        expect(link).toContain('#w=');

        // A second browser session opens the shared link and loads the setup.
        const other = await context.newPage();
        await other.goto(link);
        await other.waitForSelector('#print-area');
        await other.getByTestId('apply-share-link').click();

        await expect(other.locator('input[name="subject"]')).toHaveValue('Link ile gelen Konu');
        await expect(other.locator('input[name="studentName"]')).toHaveValue('Deniz Kaya');
        await expect(other.getByTestId('print-page-abstract')).toContainText('Linkle gelen gövde');

        // The fragment is consumed so a reload does not re-apply it.
        await expect(other.getByTestId('apply-share-link')).toHaveCount(0);
        await other.close();
    });
});
