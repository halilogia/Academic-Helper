# 🧠 Knowledge Base - Academic Helper

## 📐 Academic Standards & Formatting
- **Typography Hierarchy** (applied in `DocumentPreview.tsx`):
  - Institution / title block: `16pt` bold.
  - Assignment subject: `14pt` bold.
  - Assignment type, student, advisor, city/year: `12pt` regular.
- **Font**: `Times New Roman` → `Times` → `serif` (declared in `src/index.css`); a Google Fonts import acts as the network fallback.
- **Page box**: `#print-area` is `210mm × 1122px` (padding `3cm` vertical, `2.5cm` horizontal); jsPDF writes a real A4 sheet at `margin: 0`. The height is a **whole-pixel value on purpose** — see the drift note below.
- **Validation before export**: subject must be non-default and student name/number must differ from the placeholders, otherwise the download is rejected with an alert.

## ⚙️ Technical Gotchas
- **Do not size the cover in `mm`.** html2pdf.js computes the page box as `Math.floor(297 × 96 / 25.4) = 1122px`, but a CSS `height: 297mm` element measures `1122.52px`. The half-pixel overshoot makes html2pdf slice off a second, blank page. `#print-area` therefore uses `height: 1122px` (0.14 mm short of A4). The e2e test asserts the produced PDF has exactly one page, so this is covered.
- **`oklch()` breaks html2canvas.** Tailwind v4 emits its default palette as CSS Color 4 `oklch()`. html2canvas (inside html2pdf.js) throws `Attempting to parse an unsupported color function "oklch"` and the PDF is never produced. Every colour shade the app uses is therefore redeclared as sRGB hex in the `@theme` block of `src/index.css`. **Adding a new Tailwind colour utility without a hex mirror breaks PDF export** — `src/__tests__/palette.test.ts` scans `src/` and fails first.
- **A stale image `onError` can win a race.** The logo `<img>` is keyed by `src`: without the key, React reuses the same DOM element and a pending error event from the *previous* URL fires on the new one, flipping the app into the "image failed" state right after a successful upload.
- **html2pdf.js scaling**: `html2canvas.scale` is clamped to `2` in `getPdfOptions()` for print resolution without inflating the file.
- **Drift is an overflow problem**: if `#print-area` content exceeds the page box, html2pdf emits a shifted or extra page. Long values must wrap (`break-words`), never `shrink-0`+clip.
- **Fonts and images block the raster**: the default logo points at a remote host, so html2canvas can stall or taint the canvas. Tests use the local `e2e/fixtures/logo.png`.
- **File inputs need test ids.** The panel has more than one `<input type="file">` (logo, bibliography import), so e2e tests address them by `data-testid`, never by element type.
- **LocalStorage keys** (see `src/constants/index.ts`):
  - `academicHelperTemplates`: JSON array of saved cover templates.
  - `academicHelperLang`: UI language preference (`tr` or `en`).
  - `theme`: `light` or `dark`.
  - Cover form field values are **not** persisted.
- **Metadata APIs**: DOI input is routed to CrossRef, ISBN-10/13 to OpenLibrary; anything else is rejected as an invalid format.
- **Bibliography import**: `importService.ts` reads `.bib` and `.ris` (dispatch on extension, falling back to content sniffing), cleans LaTeX accents/escapes, normalises `45--67` page ranges to `45-67`, and ignores unknown entry types. Bulk export writes `bibliography.bib` / `bibliography.ris`.
- **IEEE is a numbered style**: `formatCitation(record, style, lang, index?)` prefixes `[n]` only for IEEE and only when a list position is passed, which is how the imported bibliography list renders.

## 🧪 Testing
- `npm test` — Vitest (jsdom) over `src/**/*.{test,spec}.{ts,tsx}`; pure-function focus on `citationFormats.ts`, `citationService.ts` and `importService.ts`, plus the source-level palette guard.
- `npm run test:e2e` — Playwright builds the app and serves it with `vite preview` on port 4173. `pdf-layout.spec.ts` asserts A4 geometry, no overflow, a committed screenshot baseline and a single-page A4 PDF; `citation-workflow.spec.ts` covers `.bib` import, style switching, bulk export and the university preset.
- `npm run test:all` — typecheck → lint → unit → e2e. This is the gate to run before pushing, and exactly what CI runs.
- The visual baseline is Windows-only (`print-area-a4-chromium-win32.png`); `playwright.config.ts` sets `grepInvert` on other platforms so the rest of the suite still runs on Linux CI.
- When port 4173 is already taken, kill the listener first: Playwright reuses an existing server and would then serve a **stale `dist`**.
- Regenerate the visual baseline only for intentional design changes: `npx playwright test --update-snapshots`.
