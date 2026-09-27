import { test, expect, Page } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { readFileSync } from 'node:fs';

const here = dirname(fileURLToPath(import.meta.url));
const PDF_FIXTURE = join(here, 'fixtures', 'references.pdf');

const open = async (page: Page) => {
    await page.goto('/');
    await page.waitForSelector('#print-area');
};

const enableAbstract = async (page: Page) => {
    await page.getByLabel('Abstract page').check();
    await expect(page.getByTestId('abstract-fields')).toBeVisible();
};

const typeInEditor = async (page: Page, html: string) => {
    await page.getByTestId('rich-text-editor').evaluate((node, value) => {
        (node as HTMLElement).innerHTML = value;
        node.dispatchEvent(new Event('input', { bubbles: true }));
    }, html);
};

const downloadText = async (page: Page, testId: string, name: string): Promise<string> => {
    const downloadPromise = page.waitForEvent('download');
    await page.getByTestId(testId).click();
    const download = await downloadPromise;
    const filePath = join(test.info().outputPath(), name);
    await download.saveAs(filePath);
    return readFileSync(filePath, 'utf8');
};

/**
 * The rich text editor, the style checker and the reference scanner. All three
 * write into the document, so each test checks the preview as well as the
 * LaTeX export — the two can only disagree if a conversion is broken.
 */
test.describe('rich text abstract', () => {
    test.beforeEach(async ({ page }) => {
        await open(page);
        await enableAbstract(page);
    });

    test('keeps the formatting in the printed page', async ({ page }) => {
        await typeInEditor(page, '<p>Kalın <strong>ve</strong> <em>italik</em> metin.</p>');
        await expect(page.getByTestId('abstract-body')).toContainText('Kalın');
        await expect(page.getByTestId('abstract-body').locator('strong')).toHaveText('ve');
        await expect(page.getByTestId('abstract-body').locator('em')).toHaveText('italik');
    });

    test('pastes as plain text so a payload cannot run', async ({ page }) => {
        // A real paste: the clipboard carries both an HTML and a text flavour,
        // and a browser would insert the HTML as live markup.
        await page.getByTestId('rich-text-editor').evaluate((node) => {
            const data = new DataTransfer();
            data.setData('text/html', '<img src=x onerror="window.__xss=1"><b>kalın</b>');
            data.setData('text/plain', '<img src=x onerror="window.__xss=1">kalın');
            node.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
        });

        await expect(page.getByTestId('abstract-body')).toContainText('kalın');
        expect(await page.evaluate(() => (window as unknown as { __xss?: number }).__xss)).toBeUndefined();
        // The payload survives as visible text, not as markup.
        await expect(page.getByTestId('abstract-body').locator('img')).toHaveCount(0);
    });

    test('strips anything unsafe from the stored value', async ({ page }) => {
        await typeInEditor(page, '<p>Güvenli</p><img src=x onerror="window.__xss=1">');
        await expect(page.getByTestId('abstract-body')).toContainText('Güvenli');
        await expect(page.getByTestId('abstract-body').locator('img')).toHaveCount(0);
        await expect(page.getByTestId('abstract-body').locator('script')).toHaveCount(0);
    });

    test('converts the formatting into LaTeX', async ({ page }) => {
        await typeInEditor(page, '<p>Kalın <strong>önemli</strong> ve <em>italik</em>.</p>');
        const tex = await downloadText(page, 'download-latex', 'rich.tex');
        expect(tex).toContain(String.raw`\textbf{\"{o}nemli}`);
        expect(tex).toContain('\\emph{italik}');
    });

    test('converts a list into LaTeX', async ({ page }) => {
        await typeInEditor(page, '<ul><li>biri</li><li>iki</li></ul>');
        const tex = await downloadText(page, 'download-latex', 'list.tex');
        expect(tex).toContain('\\begin{itemize}');
        expect(tex).toContain('\\item biri');
    });

    test('escapes the LaTeX specials in the body', async ({ page }) => {
        await typeInEditor(page, '<p>% 100 & İşletme</p>');
        const tex = await downloadText(page, 'download-latex', 'escaped-abstract.tex');
        expect(tex).toContain('\\%');
        expect(tex).toContain('\\&');
        expect(tex).toContain('\\.{I}');
    });
});

test.describe('academic style checker', () => {
    test.beforeEach(async ({ page }) => {
        await open(page);
        await enableAbstract(page);
    });

    test('reports a clean text as clean', async ({ page }) => {
        await typeInEditor(page, '<p>Bu temiz bir cümledir.</p>');
        await expect(page.getByTestId('style-checker-toggle')).toContainText('no issues found');
    });

    test('lists the mechanical problems it finds', async ({ page }) => {
        await typeInEditor(page, '<p>bir  iki , the the "quoted" kelime - kelime</p>');
        await page.getByTestId('style-checker-toggle').click();

        const body = page.getByTestId('style-checker-body');
        await expect(body).toContainText('Double space');
        await expect(body).toContainText('Space before punctuation');
        await expect(body).toContainText('Repeated word');
        await expect(body).toContainText('Straight quote');
    });

    test('fixes the mechanical problems on request', async ({ page }) => {
        await typeInEditor(page, '<p>bir  iki , the the "quoted" kelime - kelime</p>');
        await page.getByTestId('style-checker-toggle').click();
        await page.getByTestId('style-fix').click();

        await expect(page.getByTestId('style-checker-toggle')).toContainText('no issues found');
        await expect(page.getByTestId('abstract-body')).toContainText('bir iki,');
        await expect(page.getByTestId('abstract-body')).toContainText('\u201Cquoted\u201D');
    });

    test('leaves a judgement call for the writer', async ({ page }) => {
        const long = `${Array.from({ length: 60 }, (_, i) => `word${i}`).join(' ')}.`;
        await typeInEditor(page, `<p>${long}</p>`);
        await page.getByTestId('style-checker-toggle').click();

        await expect(page.getByTestId('style-checker-body')).toContainText('Very long sentence');
        // A long sentence is reported, not silently rewritten.
        await expect(page.getByTestId('style-fix')).toHaveCount(0);
    });
});

test.describe('smart reference scanner', () => {
    test.beforeEach(async ({ page }) => {
        await open(page);
    });

    const REFERENCES = `References
Yılmaz, A., & Kaya, E. (2021). A study of logic. Felsefe Dergisi, 12(3), 45-67. https://doi.org/10.1234/abc.5678
Kant, I. (1781). Saf aklın eleştirisi. Cambridge Press.`;

    test('parses a pasted reference list', async ({ page }) => {
        await page.getByTestId('scanner-text').fill(REFERENCES);

        const results = page.getByTestId('scanner-results');
        await expect(results).toContainText('Yılmaz');
        await expect(results).toContainText('Kant');
        await expect(page.getByTestId('scanner-add')).toContainText('2');
    });

    test('adds the scanned records to the library', async ({ page }) => {
        await page.getByTestId('scanner-text').fill(REFERENCES);
        await page.getByTestId('scanner-add').click();

        const items = page.locator('[data-testid="citation-import"] ol li button');
        await expect(items).toHaveCount(2);
        await expect(items.first()).toContainText('A study of logic');
        await expect(page.locator('[data-testid="reference-scanner"] [role="status"]')).toContainText('2 record(s) added');
    });

    test('renders the scanned records in the selected style', async ({ page }) => {
        await page.getByTestId('scanner-text').fill(REFERENCES);
        await page.getByTestId('scanner-add').click();
        await page.getByTestId('citation-style-select').selectOption('harvard');

        await expect(page.locator('[data-testid="citation-import"] ol li button').first()).toContainText(
            'Yılmaz, A. and Kaya, E. (2021)',
        );
    });

    test('reports text that holds no references', async ({ page }) => {
        await page.getByTestId('scanner-text').fill('Sadece bir giriş cümlesi.');
        await expect(page.getByTestId('scanner-error')).toBeVisible();
        await expect(page.getByTestId('scanner-add')).toHaveCount(0);
    });

    test('reads a reference list out of a PDF, in the browser', async ({ page }) => {
        await page.setInputFiles('[data-testid="reference-pdf-input"]', PDF_FIXTURE);

        const results = page.getByTestId('scanner-results');
        await expect(results).toContainText('Yilmaz', { timeout: 30_000 });
        // The "2021" in the body must not be mistaken for a reference.
        await expect(results.locator('li')).toHaveCount(2);

        await page.getByTestId('scanner-add').click();
        await expect(page.locator('[data-testid="citation-import"] ol li button')).toHaveCount(2);
    });

    test('reports a file that is not a PDF', async ({ page }) => {
        await page.setInputFiles('[data-testid="reference-pdf-input"]', {
            name: 'notes.pdf',
            mimeType: 'application/pdf',
            buffer: Buffer.from('this is not a pdf'),
        });
        await expect(page.getByTestId('scanner-error')).toBeVisible();
    });
});
