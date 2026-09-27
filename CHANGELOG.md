# 📜 Changelog - Academic Helper

All notable changes to the Academic Helper project will be documented in this file.

## [Unreleased]

### Added
- **MLA 9 and Chicago 17 citation styles** alongside APA 7, switchable at runtime from the citation panel.
- **BibTeX (`.bib`) and RIS (`.ris`) export** of the resolved record, ready for LaTeX / Zotero / Mendeley.
- **IEEE citation style** with reference numbering: `formatCitation(record, style, lang, index?)` prefixes `[n]` for IEEE when a list position is supplied, which is how the imported bibliography renders. *(completes the "Gelişmiş Kaynakça Formatları" roadmap item)*
- **`.bib` / `.ris` import** (`src/services/importService.ts`): reads Zotero, Mendeley and JabRef exports, with a LaTeX cleanup pass, `45--67` → `45-67` page normalisation, tolerant entry-type mapping and content sniffing when the extension is unknown.
- **Bibliography workbench** (`CitationImport.tsx`): a loaded library is listed in the selected style, any entry can be promoted to the citation output for copying, and the whole library is downloadable as one `bibliography.bib` / `bibliography.ris`.
- **University presets** for ODTÜ, Hacettepe, Gazi, İTÜ, Boğaziçi, Marmara, İstanbul and Ege — official institution name and city are filled in, while the faculty line is left for the student.
- Structured `CitationRecord` / `CitationAuthor` model; all formatting and serialisation logic extracted into `src/services/citationFormats.ts`, leaving `citationService.ts` responsible only for DOI/ISBN metadata resolution.
- Runtime style selector and BibTeX/RIS download buttons in `CitationHelper`, with `tr`/`en` strings for all new labels.
- Vitest unit suite covering the APA/MLA/Chicago/IEEE formatters, the HTML/plain-text helpers, BibTeX/RIS serialisation, the CrossRef/OpenLibrary routing and the BibTeX/RIS readers.
- Playwright end-to-end suite (`e2e/pdf-layout.spec.ts`) acting as a guard against html2pdf.js page drift: exact A4 geometry, no internal overflow, long-value wrapping, a committed visual baseline, and an assertion on the produced PDF itself (single page, A4 MediaBox 595.28 × 841.89 pt).
- New npm scripts: `typecheck`, `test`, `test:watch`, `test:coverage`, `test:e2e`, `test:all`.
- Committed visual baseline `e2e/pdf-layout.spec.ts-snapshots/print-area-a4-chromium-win32.png` and local fixtures (`logo.png`, `refs.bib`) so the tests never depend on a third-party host.
- Citation state, import and export extracted into `src/hooks/useCitation.ts`, keeping `App.tsx` under the 300-line lint ceiling.
- `src/__tests__/palette.test.ts` — a source-level guard that fails when a Tailwind colour utility is used without a matching sRGB hex override, so the html2canvas fix cannot silently regress.
- `e2e/citation-workflow.spec.ts` — Playwright coverage for `.bib` import, style switching with IEEE numbering, entry selection, bulk BibTeX/RIS download (asserting file contents) and the university preset.
- GitHub Actions CI (`.github/workflows/ci.yml`) running `npm ci` + `typecheck` + `lint` + unit + e2e on every push and pull request, plus `.npmrc` pinning `legacy-peer-deps=true` so installs match the lockfile.
- `data-testid` hooks (`logo-input`, `citation-import-input`, `university-preset`) so e2e tests never rely on element type or UI language.

### Changed
- Cover sections use `break-words` so long university / subject values wrap instead of overflowing the A4 box.
- `#print-area` geometry moved from Tailwind classes to `index.css` and pinned to `210mm × 1122px`; see the fix below.
- Documentation refreshed against the real source tree: `ARCHITECTURE.md`, `ARCHITECTURE_AUTO_GENERATED.md`, `docs/KNOWLEDGE.md` and `README.md`.

### Fixed
- **PDF export was completely broken:** `Error: Attempting to parse an unsupported color function "oklch"`. Tailwind v4 emits its palette as CSS Color 4 `oklch()`, which html2canvas cannot parse, so generation aborted before any file was produced. The palette used by the app is now pinned to sRGB hex values in the `@theme` block of `src/index.css`, guarded by a unit test.
- **Trailing blank page in the PDF.** html2pdf.js floors the A4 page box to whole CSS pixels (`Math.floor(297 × 96 / 25.4) = 1122px`) while a `height: 297mm` element measures `1122.52px`; the half-pixel overshoot made html2pdf split the cover across two pages. `#print-area` is now `210mm × 1122px` — 0.14 mm short of A4, invisible on paper, and one page out of the box.
- **Uploading a logo could leave the preview stuck on "image failed".** React reused the same `<img>` element, so a pending error event from the previous URL fired on the new one. The element is now keyed by `src`.
- RIS export dropped the end page (`SP 45-67` is now `SP 45` + `EP 67`), so RIS round-trips no longer lose the range.
- `citationService.ts` no longer relies on `any` for the CrossRef payload.
- `test.info().outputPath` was called as a property instead of a function in the PDF e2e test.

### Roadmap
`[Unreleased]` closes every v1.1.0 item. Carried into the rewritten [ROADMAP.md](ROADMAP.md): multi-page documents, cloud sync, LaTeX export, rich-text editor, AI reference parser.

## [1.0.0] - 2026-08-25
### Added
- Complete rewrite from monolithic prototype to modern React 19 + TypeScript + Vite architecture.
- Live A4 cover preview with real-time responsive rendering.
- Standard 16-14-12 pt academic typography hierarchy (Times New Roman fallback with Google Fonts).
- High-fidelity PDF generation and export using `html2pdf.js`.
- Fast APA 7 format bibliography generator with DOI and ISBN metadata resolution.
- LocalStorage-backed template manager (save, load, and delete custom cover profiles).
- Multilingual interface support (English / Turkish).
- Custom logo upload and aspect ratio preserve controls.
- GNU General Public License v3.0 licensing.
