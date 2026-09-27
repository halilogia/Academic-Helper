import { test, expect, Page } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { readFileSync } from 'node:fs';

const here = dirname(fileURLToPath(import.meta.url));
const BIB_FIXTURE = join(here, 'fixtures', 'refs.bib');

const open = async (page: Page) => {
    await page.goto('/');
    await page.waitForSelector('#print-area');
};

/**
 * Keyboard and assistive-technology contract: the modal must not leak focus,
 * the status messages must be announced, and the file pickers have to be
 * reachable without a mouse.
 */
test.describe('accessibility', () => {
    test.beforeEach(async ({ page }) => {
        await open(page);
    });

    test('the reset dialog is a modal that traps focus', async ({ page }) => {
        await page.getByTestId('reset-open').focus();
        await page.keyboard.press('Enter');

        const dialog = page.getByRole('dialog');
        await expect(dialog).toBeVisible();
        await expect(dialog).toHaveAttribute('aria-modal', 'true');
        await expect(dialog).toHaveAttribute('aria-labelledby', 'reset-modal-title');

        // Focus starts inside the dialog...
        const focusedInside = await page.evaluate(
            () => document.querySelector('[role="dialog"]')?.contains(document.activeElement) ?? false,
        );
        expect(focusedInside).toBe(true);

        // ...and Tab never leaves it.
        for (let i = 0; i < 5; i += 1) {
            await page.keyboard.press('Tab');
            const stillInside = await page.evaluate(
                () => document.querySelector('[role="dialog"]')?.contains(document.activeElement) ?? false,
            );
            expect(stillInside).toBe(true);
        }
    });

    test('Escape closes the dialog and focus returns to the trigger', async ({ page }) => {
        await page.getByTestId('reset-open').click();
        await expect(page.getByRole('dialog')).toBeVisible();

        await page.keyboard.press('Escape');
        await expect(page.getByRole('dialog')).toHaveCount(0);
        await expect(page.getByTestId('reset-open')).toBeFocused();
    });

    test('cancelling the reset closes the dialog and restores focus', async ({ page }) => {
        await page.getByTestId('reset-open').click();
        await page.getByTestId('reset-cancel').click();

        await expect(page.getByRole('dialog')).toHaveCount(0);
        await expect(page.getByTestId('reset-open')).toBeFocused();
    });

    test('status messages are announced through a live region', async ({ page }) => {
        const status = page.locator('[role="status"]');
        await expect(status).toHaveAttribute('aria-live', 'polite');
        await expect(status).toHaveAttribute('aria-atomic', 'true');

        // The region exists before there is anything to say, so the insertion of
        // the text is what gets announced.
        await expect(status).toHaveCount(1);
        await expect(status).toBeEmpty();
    });

    test('the status region reports a completed action', async ({ page }) => {
        await page.setInputFiles('[data-testid="citation-import-input"]', BIB_FIXTURE);
        await expect(page.locator('[role="status"]')).toContainText('2 records imported');
    });

    test('the file pickers are reachable by keyboard', async ({ page }) => {
        for (const testId of ['logo-input', 'citation-import-input', 'workspace-import-input']) {
            await page.getByTestId(testId).focus();
            await expect(page.getByTestId(testId)).toBeFocused();
        }
    });

    test('the bibliography list can be walked with the arrow keys', async ({ page }) => {
        await page.setInputFiles('[data-testid="citation-import-input"]', BIB_FIXTURE);
        const items = page.locator('[data-testid="citation-import"] ol li button');
        await expect(items).toHaveCount(2);

        await items.first().focus();
        await page.keyboard.press('ArrowDown');
        await expect(items.nth(1)).toBeFocused();

        await page.keyboard.press('ArrowDown');
        await expect(items.nth(1)).toBeFocused();

        await page.keyboard.press('ArrowUp');
        await expect(items.first()).toBeFocused();

        await page.keyboard.press('End');
        await expect(items.nth(1)).toBeFocused();
    });

    test('the icon-only controls carry a label', async ({ page }) => {
        await expect(page.getByTestId('toggle-theme')).toHaveAttribute('aria-label', /.+/);
        await expect(page.getByTestId('toggle-ui-language')).toHaveAttribute('aria-label', /.+/);
        await expect(page.getByTestId('content-language')).toHaveAttribute('aria-label', /.+/);
    });

    test('the page declares its interface language', async ({ page }) => {
        await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    });
});

/**
 * The document language is independent of the interface language: it drives the
 * cover defaults, the LaTeX `babel` package and the snapshot.
 */
test.describe('document language', () => {
    test.beforeEach(async ({ page }) => {
        await open(page);
    });

    test('defaults to Turkish while the interface is English', async ({ page }) => {
        await expect(page.locator('html')).toHaveAttribute('lang', 'en');
        await expect(page.getByTestId('content-language')).toHaveValue('tr');
        await expect(page.locator('input[name="headerLine2"]')).toHaveValue('BİLECİK ŞEYH EDEBALİ ÜNİVERSİTESİ');
    });

    test('changing it switches the cover defaults after a reset', async ({ page }) => {
        await page.getByTestId('content-language').selectOption('en');
        // The current document is untouched until it is reset.
        await expect(page.locator('input[name="headerLine2"]')).toHaveValue('BİLECİK ŞEYH EDEBALİ ÜNİVERSİTESİ');

        await page.getByTestId('reset-open').click();
        await page.getByTestId('reset-confirm').click();

        await expect(page.locator('input[name="headerLine2"]')).toHaveValue('YOUR UNIVERSITY NAME');
        await expect(page.locator('input[name="city"]')).toHaveValue('CITY NAME');
    });

    test('does not change the interface language', async ({ page }) => {
        await page.getByTestId('content-language').selectOption('en');
        await expect(page.locator('html')).toHaveAttribute('lang', 'en');
        await expect(page.getByTestId('toggle-ui-language')).toBeVisible();
        // The interface is still English: its own labels are untranslated.
        await expect(page.getByTestId('reset-open')).toContainText('Reset');
    });

    test('picks the matching babel package for the LaTeX export', async ({ page }) => {
        const downloadTex = async (name: string) => {
            const downloadPromise = page.waitForEvent('download');
            await page.getByTestId('download-latex').click();
            const download = await downloadPromise;
            const filePath = join(test.info().outputPath(), name);
            await download.saveAs(filePath);
            return readFileSync(filePath, 'utf8');
        };

        expect(await downloadTex('tr.tex')).toContain('\\selectlanguage{turkish}');

        await page.getByTestId('content-language').selectOption('en');
        expect(await downloadTex('en.tex')).toContain('\\selectlanguage{english}');
    });

    test('travels in the exported snapshot', async ({ page }) => {
        await page.getByTestId('content-language').selectOption('en');

        const downloadPromise = page.waitForEvent('download');
        await page.getByTestId('export-workspace').click();
        const download = await downloadPromise;

        const filePath = join(test.info().outputPath(), 'setup.json');
        await download.saveAs(filePath);
        const snapshot = JSON.parse(readFileSync(filePath, 'utf8'));

        expect(snapshot.contentLanguage).toBe('en');
        expect(snapshot.lang).toBe('en');
    });

    test('is restored from a shared snapshot', async ({ page }) => {
        await page.setInputFiles('[data-testid="workspace-import-input"]', {
            name: 'shared.ahelper.json',
            mimeType: 'application/json',
            buffer: Buffer.from(
                JSON.stringify({
                    version: 1,
                    lang: 'tr',
                    contentLanguage: 'en',
                    theme: 'light',
                    form: { subject: 'Paylaşılan Konu', city: 'İZMİR', year: '2030' },
                    abstractPage: { enabled: false, title: 'Özet', body: '', keywords: '' },
                    tocPage: { enabled: false, title: 'İçindekiler', items: [] },
                    templates: [],
                    citations: [],
                }),
                'utf8',
            ),
        });

        await expect(page.getByTestId('content-language')).toHaveValue('en');
        await expect(page.locator('html')).toHaveAttribute('lang', 'tr');
    });
});
