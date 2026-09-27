# 🧠 Knowledge Base - Academic Helper

## 📐 Academic Standards & Formatting
- **Typography Hierarchy** (applied in `DocumentPreview.tsx`):
  - Institution / title block: `16pt` bold.
  - Assignment subject: `14pt` bold.
  - Assignment type, student, advisor, city/year: `12pt` regular.
- **Font**: `Times New Roman` → `Times` → `serif` (declared in `src/index.css`); a Google Fonts import acts as the network fallback.
- **Page box**: every sheet is a `.ah-page` of `210mm × 1122px` (padding `3cm` vertical, `2.5cm` horizontal); jsPDF writes real A4 pages at `margin: 0`. The height is a **whole-pixel value on purpose** — see the drift notes below.
- **Validation before export**: subject must be non-default and student name/number must differ from the placeholders, otherwise the download is rejected with an alert.

## ⚙️ Technical Gotchas
- **Do not size the pages in `mm`.** html2pdf.js computes the page box as `Math.floor(297 × 96 / 25.4) = 1122px`, but a CSS `height: 297mm` element measures `1122.52px`. The half-pixel overshoot makes html2pdf slice off a second, blank page. `.ah-page` therefore uses `height: 1122px` (0.14 mm short of A4).
- **Nothing may add height between the pages.** html2pdf measures the container's height on the *live* element to decide how many sheets to emit, so the preview's spacing is part of the page count. The sheets are flush and separated with `outline` (which paints without adding layout height); `getPdfOptions().html2canvas.onclone` collapses any gap as a second line of defence. A `gap-6` here produced a blank fourth page — the e2e suite asserts the PDF page count equals the number of `.ah-page` elements.
- **`oklch()` breaks html2canvas.** Tailwind v4 emits its default palette as CSS Color 4 `oklch()`. html2canvas (inside html2pdf.js) throws `Attempting to parse an unsupported color function "oklch"` and the PDF is never produced. Every colour shade the app uses is therefore redeclared as sRGB hex in the `@theme` block of `src/index.css`. **Adding a new Tailwind colour utility without a hex mirror breaks PDF export** — `src/__tests__/palette.test.ts` scans `src/` and fails first.
- **A stale image `onError` can win a race.** The logo `<img>` is keyed by `src` *and* the error is only cleared once the file has been read: without both, a pending error from the previous URL fires on the new element and flips the app into the "image failed" state right after a successful upload.
- **html2pdf.js scaling**: `html2canvas.scale` is clamped to `2` in `getPdfOptions()` for print resolution without inflating the file.
- **Drift is an overflow problem**: if a `.ah-page`'s content exceeds the page box, html2pdf emits a shifted or extra page. Long values must wrap (`break-words`), never `shrink-0`+clip.
- **Fonts and images block the raster**: the default logo points at a remote host, so html2canvas can stall or taint the canvas. Tests use the local `e2e/fixtures/logo.png`.
- **File inputs need test ids.** The panel has three `<input type="file">` (logo, bibliography import, workspace import), so e2e tests address them by `data-testid`, never by element type.
- **LaTeX export is a compiler, not a copy.** `latexExport.ts` escapes the LaTeX specials and writes Turkish letters as macros (`ş` → `\c{s}`, `İ` → `\.{I}`, `ğ` → `\u{g}`). Watch the class in `texTr`'s replace: a letter missing there is emitted raw and the document will not compile.
- **One citation key, three exports.** `citeKey()` in `citationFormats.ts` is the single source for the `.bib` key, the `\bibitem{}` key and the `\cite{}` key. It skips leading stop words so "A Study of Logic" becomes `…2021study`, not `…2021a`; `citeKeys()` appends a counter so a repeated key cannot produce invalid BibTeX.
- **Cite keys are substituted after escaping.** `applyCiteKeys` runs on the already-escaped text, otherwise `texTr` would turn `\cite{key}`'s braces into `\{`. Only keys that exist in the library are replaced, so `[dipnot]` survives.
- **Rich text HTML is untrusted at every exit.** The abstract is stored as HTML and reaches the print stack (`dangerouslySetInnerHTML`), the LaTeX file and the share link. `sanitizeRichText` is the only way HTML reaches any of them: an allowlist of tags, `javascript:` links dropped, scripts/SVG/MathML removed, and over-long input degraded to escaped plain text. A unit test pins the allowlist.
- **A sanitiser cannot save you from a paste.** The browser inserts pasted HTML into a `contenteditable` as live markup, so an `onerror` payload fires before React ever sees the value. `RichTextEditor` intercepts `paste` and inserts `text/plain`; formatting is only reachable through the toolbar. Keep that handler if the editor is ever rewritten.
- **`richTextToPlainText` collapses whitespace, `richTextToRawText` does not.** The style checker must use the raw one, or it can never see a double space or a trailing blank.
- **PDF text extraction loses line breaks.** `splitReferenceList` therefore has a single-line fallback keyed on a surname + initials + year, and an entry only counts as a reference if it carries a year or a quoted title. A DOI that runs straight into the next surname is unresolvable; the two entries stay joined rather than being lost.
- **pdf.js is imported dynamically** in `pdfText.ts` so it never reaches the main bundle (it is a ~430 kB lazy chunk plus a separate worker asset) and never runs under jsdom in the unit tests.
- **LaTeX conversion order matters:** straight quotes are LaTeX-ised first, then the specials, then the Turkish macros — the macros' own braces and quotes have to stay literal.
- **LocalStorage keys** (see `src/constants/index.ts`):
  - `academicHelperTemplates`: JSON array of saved cover templates.
  - `academicHelperLang`: UI language preference (`tr` or `en`).
  - `academicHelperContentLang`: language of the cover and the exported `.tex` (`tr` or `en`).
  - `theme`: `light` or `dark`.
  - Cover form field values are **not** persisted.
- **Two languages, two jobs.** The UI language only translates labels. The document language fills the cover defaults for a new/reset document and selects the LaTeX `babel` package; switching it never rewrites text the student has already typed. `document.documentElement.lang` follows the **UI** language, which is what a screen reader announces.
- **A live region must exist before its content.** `StatusMessage` is always in the DOM and only its text changes — a region inserted together with its first message is announced unreliably. The same pattern applies to anything else that reports results.
- **Metadata APIs**: DOI input is routed to CrossRef, ISBN-10/13 to OpenLibrary; anything else is rejected as an invalid format.
- **Bibliography import**: `importService.ts` reads `.bib` and `.ris` (dispatch on extension, falling back to content sniffing), cleans LaTeX accents/escapes, normalises `45--67` page ranges to `45-67`, and ignores unknown entry types. Bulk export writes `bibliography.bib` / `bibliography.ris`.
- **IEEE is a numbered style**: `formatCitation(record, style, lang, index?)` prefixes `[n]` for the styles listed in `NUMBERED_STYLES` (IEEE and GB/T 7714) and only when a list position is passed, which is how the imported bibliography list renders. Adding a new numbered style means adding it there, not editing the formatter.
- **Sync has no server.** `syncService.ts` serialises a `Workspace` to JSON, or to a `#w=<base64url>` URL fragment. Embedded logo data URLs are stripped from links (with the count reported) to keep the URL short; the fragment is consumed on load so a reload does not re-apply it.

## 🧪 Testing
- `npm test` — Vitest (jsdom) over `src/**/*.{test,spec}.{ts,tsx}`; pure-function focus on the five services, plus the source-level palette guard and the html2pdf options guard.
- `npm run test:e2e` — Playwright builds the app and serves it with `vite preview` on port 4173. `pdf-layout.spec.ts` asserts A4 geometry, no overflow, a committed screenshot baseline, the single-page cover PDF and the multi-page page count; `citation-workflow.spec.ts` covers `.bib` import, style switching, bulk export and the university preset; `export-sync.spec.ts` covers the LaTeX download, the JSON snapshot and the share-link round trip across two browser contexts.
- `npm run test:all` — typecheck → lint → unit → e2e. This is the gate to run before pushing, and exactly what CI runs.
- The visual baseline is Windows-only (`print-area-a4-chromium-win32.png`); `playwright.config.ts` sets `grepInvert` on other platforms so the rest of the suite still runs on Linux CI.
- When port 4173 is already taken, kill the listener first: Playwright reuses an existing server and would then serve a **stale `dist`**.
- Regenerate the visual baseline only for intentional design changes: `npx playwright test --update-snapshots`.
