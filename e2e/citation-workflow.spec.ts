import { test, expect, Page } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { readFileSync } from 'node:fs';

const here = dirname(fileURLToPath(import.meta.url));
const BIB_FIXTURE = join(here, 'fixtures', 'refs.bib');

/**
 * Covers the citation panel end to end: loading a `.bib` file as a working
 * bibliography, re-rendering it in another style (IEEE adds the `[n]` reference
 * numbers), promoting an entry to the copyable output, and downloading the
 * whole library again.
 */
const importFixture = async (page: Page) => {
    await page.setInputFiles('[data-testid="citation-import-input"]', BIB_FIXTURE);
    await expect(page.locator('[data-testid="citation-import"] ol li')).toHaveCount(2);
};

test.describe('citation library import', () => {
    test.beforeEach(async ({ page }) => {
        await page.goto('/');
        await page.waitForSelector('#print-area');
    });

    test('loads a .bib file and lists every record', async ({ page }) => {
        await importFixture(page);

        const items = page.locator('[data-testid="citation-import"] ol li button');
        await expect(items.first()).toContainText('Yılmaz, A., & Kaya, E. (2021)');
        await expect(items.nth(1)).toContainText('Kant, I. (1781)');

        // The first record becomes the working copy.
        await expect(page.locator('[data-testid="citation-output"]')).toContainText('A Study of Logic');
    });

    test('re-renders the list and numbers it in IEEE', async ({ page }) => {
        await importFixture(page);
        await page.getByTestId('citation-style-select').selectOption('ieee');

        const items = page.locator('[data-testid="citation-import"] ol li button');
        await expect(items.first()).toContainText('[1] A. Yılmaz and E. Kaya');
        await expect(items.nth(1)).toContainText('[2] I. Kant');
    });

    test('offers every registered style', async ({ page }) => {
        await importFixture(page);
        const options = page.getByTestId('citation-style-select').locator('option');
        await expect(options).toHaveText([
            'APA 7',
            'MLA 9',
            'Chicago 17',
            'IEEE',
            'Harvard',
            'Turabian',
            'GB/T 7714',
        ]);
    });

    test('renders Harvard without a reference number', async ({ page }) => {
        await importFixture(page);
        await page.getByTestId('citation-style-select').selectOption('harvard');

        const items = page.locator('[data-testid="citation-import"] ol li button');
        await expect(items.first()).toContainText('Yılmaz, A. and Kaya, E. (2021)');
        await expect(items.first()).not.toContainText('[1]');
    });

    test('numbers GB/T 7714 and marks the document type', async ({ page }) => {
        await importFixture(page);
        await page.getByTestId('citation-style-select').selectOption('gb7714');

        const items = page.locator('[data-testid="citation-import"] ol li button');
        await expect(items.first()).toContainText('[1] YILMAZ A, KAYA E. A Study of Logic[J]');
        await expect(items.nth(1)).toContainText('[2] KANT I. Critique of Pure Reason[M]');
        // GB/T 7714 uses a plain hyphen in the page range.
        await expect(items.first()).toContainText('45-67');
    });

    test('formats a Turabian bibliography entry', async ({ page }) => {
        await importFixture(page);
        await page.getByTestId('citation-style-select').selectOption('turabian');
        await expect(page.locator('[data-testid="citation-import"] ol li button').first()).toContainText(
            'Yılmaz, Ahmet, and Elif Kaya',
        );
    });

    test('promotes the selected entry to the citation output', async ({ page }) => {
        await importFixture(page);

        await page.locator('[data-testid="citation-import"] ol li button').nth(1).click();
        await expect(page.locator('[data-testid="citation-output"]')).toContainText('Critique of Pure Reason');

        // Only one entry is "current" at a time.
        await expect(page.locator('[data-testid="citation-import"] ol li button[aria-current="true"]')).toHaveCount(1);
    });

    test('downloads the whole library as one BibTeX file', async ({ page }) => {
        await importFixture(page);

        const downloadPromise = page.waitForEvent('download');
        await page.getByTestId('export-all-bibtex').click();
        const download = await downloadPromise;

        expect(download.suggestedFilename()).toBe('bibliography.bibtex');

        const filePath = join(test.info().outputPath(), 'library.bib');
        await download.saveAs(filePath);
        const bib = readFileSync(filePath, 'utf8');

        expect(bib.match(/^@/gm)).toHaveLength(2);
        expect(bib).toContain('@article{');
        expect(bib).toContain('@book{');
        expect(bib).toContain('doi = {10.1234/abc.5678}');
    });

    test('exports the imported library as RIS', async ({ page }) => {
        await importFixture(page);

        const downloadPromise = page.waitForEvent('download');
        await page.getByTestId('export-all-ris').click();
        const download = await downloadPromise;

        expect(download.suggestedFilename()).toBe('bibliography.ris');

        const filePath = join(test.info().outputPath(), 'library.ris');
        await download.saveAs(filePath);
        const ris = readFileSync(filePath, 'utf8');

        expect(ris.match(/^TY {2}- /gm)).toHaveLength(2);
        expect(ris).toContain('ER  -');
    });

    test('reports a file it cannot read', async ({ page }) => {
        await page.setInputFiles('[data-testid="citation-import-input"]', {
            name: 'notes.txt',
            mimeType: 'text/plain',
            buffer: Buffer.from('just some prose'),
        });

        await expect(page.getByText('This file could not be read as BibTeX or RIS.')).toBeVisible();
        await expect(page.locator('[data-testid="citation-import"] ol li')).toHaveCount(0);
    });
});

test.describe('university preset', () => {
    test('fills the university name and city', async ({ page }) => {
        await page.goto('/');
        await page.waitForSelector('#print-area');

        await page.getByTestId('university-preset').selectOption('odtu');

        await expect(page.locator('input[name="headerLine2"]')).toHaveValue('ORTA DOĞU TEKNİK ÜNİVERSİTESİ');
        await expect(page.locator('input[name="city"]')).toHaveValue('ANKARA');
        await expect(page.locator('#print-area')).toContainText('ORTA DOĞU TEKNİK ÜNİVERSİTESİ');
    });

    test('leaves the faculty line for the student to fill in', async ({ page }) => {
        await page.goto('/');
        await page.waitForSelector('#print-area');

        const faculty = page.locator('input[name="headerLine3"]');
        const before = await faculty.inputValue();
        await page.getByTestId('university-preset').selectOption('boun');

        expect(await faculty.inputValue()).toBe(before);
    });
});
