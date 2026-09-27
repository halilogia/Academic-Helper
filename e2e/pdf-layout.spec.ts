import { test, expect, Page } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { readFileSync } from 'node:fs';

const __dirname = dirname(fileURLToPath(import.meta.url));


/**
 * Layout guards for the html2pdf.js export.
 *
 * html2pdf.js rasterises the print stack with html2canvas and then scales the
 * bitmap into A4 pages. The classic failure mode is *drift*: a page element is
 * slightly larger than the page box, so html2pdf emits a second, near-empty
 * page or the content is offset/cropped. These tests assert the real geometry
 * and the real produced PDF (page count + page size) rather than trusting the CSS.
 */

/**
 * Every page is sized 210mm x 1122px in `index.css`: html2pdf floors the A4
 * page box to whole CSS pixels, and a fractional element height makes it emit
 * a trailing blank page. 0.5mm of slack absorbs that sub-pixel rounding.
 */
const A4 = { widthMm: 210, heightMm: 297 };
const MM_TO_PX = 96 / 25.4;
const A4_PX = { width: A4.widthMm * MM_TO_PX, height: Math.floor(A4.heightMm * MM_TO_PX) };
/** 0.5mm of slack absorbs sub-pixel rounding. */
const TOLERANCE_PX = 0.5 * MM_TO_PX;

const PRINT_AREA = '#print-area';

const fillRequiredFields = async (page: Page) => {
  await page.fill('input[name="subject"]', 'Etik ve Öteki');
  await page.fill('input[name="studentName"]', 'Deniz Kaya');
  await page.fill('input[name="studentNumber"]', '20230001');
};

const box = async (page: Page, target = page.locator(PRINT_AREA)) =>
  target.evaluate((node) => {
    const rect = node.getBoundingClientRect();
    return { width: rect.width, height: rect.height, scrollWidth: node.scrollWidth, scrollHeight: node.scrollHeight };
  });

test.describe('print area geometry (html2pdf drift guard)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForSelector(PRINT_AREA);
    await fillRequiredFields(page);
  });

  test('print area is exactly A4 with no internal overflow', async ({ page }) => {
    const { width, height, scrollWidth, scrollHeight } = await box(page);

    expect(Math.abs(width - A4_PX.width)).toBeLessThanOrEqual(TOLERANCE_PX);
    expect(Math.abs(height - A4_PX.height)).toBeLessThanOrEqual(TOLERANCE_PX);

    // Overflowing content is what pushes html2pdf onto a second page.
    expect(scrollWidth).toBeLessThanOrEqual(Math.ceil(width) + 1);
    expect(scrollHeight).toBeLessThanOrEqual(Math.ceil(height) + 1);
  });

  test('long university / subject values stay inside the page box', async ({ page }) => {
    await page.fill('input[name="headerLine2"]', 'BİLECİK ŞEYH EDEBALİ ÜNİVERSİTESİ LİSANSÜSTÜ EĞİTİM ENSTİTÜSÜ');
    await page.fill('input[name="subject"]', 'Çok uzun bir ödev başlığı ' + 'x'.repeat(120));

    const { width, height, scrollWidth, scrollHeight } = await box(page);
    // Wrapping (not clipping) is what keeps html2pdf on a single page.
    expect(scrollHeight).toBeLessThanOrEqual(Math.ceil(height) + 1);
    expect(scrollWidth).toBeLessThanOrEqual(Math.ceil(width) + 1);
  });

  test('PDF download produces exactly one A4 page', async ({ page }) => {
    test.setTimeout(120_000);
    // Use a local logo so html2canvas never waits on a third-party host.
    await page.setInputFiles('[data-testid="logo-input"]', join(__dirname, 'fixtures', 'logo.png'));
    await expect(page.locator(`${PRINT_AREA} img`)).toHaveAttribute('src', /^data:image\/png;base64,/);

    page.on('console', (m) => {
      if (m.type() === 'error' || m.type() === 'warning') console.log(`[console:${m.type()}] ${m.text()}`);
    });
    page.on('pageerror', (e) => console.log(`[pageerror] ${e.message}`));
    page.on('download', (d) => console.log(`[download] ${d.suggestedFilename()}`));

    const downloadPromise = page.waitForEvent('download', { timeout: 90_000 });
    await page.getByTestId('download-pdf').click();
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toMatch(/\.pdf$/);

    const filePath = join(test.info().outputPath(), 'cover.pdf');
    await download.saveAs(filePath);

    const buffer = readFileSync(filePath);
    const text = buffer.toString('latin1');

    expect(text.startsWith('%PDF-')).toBe(true);

    // A4 in PDF points: 595.28 x 841.89
    const mediaBoxes = [...text.matchAll(/\/MediaBox\s*\[\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)/g)];
    expect(mediaBoxes.length).toBeGreaterThan(0);
    for (const [, , , x2, y2] of mediaBoxes) {
      expect(Number(x2)).toBeCloseTo(595.28, 0);
      expect(Number(y2)).toBeCloseTo(841.89, 0);
    }

    // More than one page object means html2pdf split the cover -> visual drift.
    const pageObjects = text.match(/\/Type\s*\/Page[^s]/g) ?? [];
    expect(pageObjects).toHaveLength(1);
  });

  test('print area screenshot matches the A4 baseline', async ({ page }) => {
    await expect(page.locator(PRINT_AREA)).toHaveScreenshot('print-area-a4.png', {
      maxDiffPixelRatio: 0.02,
      animations: 'disabled',
    });
  });
});

test.describe('multi-page export', () => {
  const pageCount = (buffer: Buffer): number =>
    (buffer.toString('latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).length;

  const downloadPdf = async (page: Page): Promise<Buffer> => {
    await page.setInputFiles('[data-testid="logo-input"]', join(__dirname, 'fixtures', 'logo.png'));
    await expect(page.locator(`${PRINT_AREA} img`)).toHaveAttribute('src', /^data:image\/png;base64,/);
    const downloadPromise = page.waitForEvent('download', { timeout: 90_000 });
    await page.getByTestId('download-pdf').click();
    const download = await downloadPromise;
    const filePath = join(test.info().outputPath(), `${Date.now()}.pdf`);
    await download.saveAs(filePath);
    return readFileSync(filePath);
  };

  test('the abstract and table of contents add one page each', async ({ page }) => {
    test.setTimeout(180_000);
    await page.goto('/');
    await page.waitForSelector(PRINT_AREA);
    await fillRequiredFields(page);

    // Cover only.
    expect(pageCount(await downloadPdf(page))).toBe(1);

    await page.getByLabel('Abstract page').check();
    await page.getByLabel('Table of contents page').check();
    await page.getByLabel('Abstract text').fill('Kümeler ve topoloji arasındaki ilişkiyi inceleyen bir çalışma.');
    await page.getByLabel('Keywords, comma separated').fill('küme, topoloji');
    await page.getByTestId('toc-add').click();
    await page.getByLabel('Section title').first().fill('Giriş');
    await page.getByLabel('Page', { exact: true }).first().fill('1');

    await expect(page.getByTestId('print-page-abstract')).toBeVisible();
    await expect(page.getByTestId('print-page-toc')).toBeVisible();

    // The PDF has exactly as many sheets as the preview has pages.
    const previewPages = await page.locator('.ah-page').count();
    expect(previewPages).toBe(3);
    expect(pageCount(await downloadPdf(page))).toBe(previewPages);
  });

  test('every page keeps the A4 geometry and no internal overflow', async ({ page }) => {
    await page.goto('/');
    await page.waitForSelector(PRINT_AREA);
    await page.getByLabel('Abstract page').check();
    await page.getByLabel('Abstract text').fill('word '.repeat(400));
    await page.getByLabel('Table of contents page').check();

    const pages = page.locator('.ah-page');
    await expect(pages).toHaveCount(3);
    for (let i = 0; i < 3; i += 1) {
      const { width, height, scrollWidth, scrollHeight } = await box(page, pages.nth(i));
      expect(width).toBeCloseTo(A4_PX.width, 0);
      expect(height).toBeCloseTo(A4_PX.height, 0);
      expect(scrollHeight).toBeLessThanOrEqual(Math.ceil(height) + 1);
      expect(scrollWidth).toBeLessThanOrEqual(Math.ceil(width) + 1);
    }
  });
});

