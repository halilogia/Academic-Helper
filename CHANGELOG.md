# 📜 Changelog - Academic Helper

All notable changes to the Academic Helper project will be documented in this file.

## [Unreleased]
### Added
- Bibliography styles beyond APA 7: MLA 9 and Chicago 17, switchable at runtime.
- BibTeX (`.bib`) and RIS (`.ris`) export of the resolved citation record.
- Structured `CitationRecord` model with dedicated `CitationAuthor` type; formatting logic extracted to `src/services/citationFormats.ts`.
- Vitest unit suite (25 cases) covering the APA/MLA/Chicago formatters, BibTeX/RIS serialisation and the DOI/ISBN metadata resolution.
- Playwright end-to-end suite asserting the html2pdf.js export: exact A4 geometry, no internal overflow, visual snapshot against a committed baseline, and the produced PDF being a single A4 page (595.28 x 841.89 pt).
- `typecheck`, `test`, `test:watch`, `test:coverage`, `test:e2e` and `test:all` npm scripts.

### Fixed
- PDF export failing with `Attempting to parse an unsupported color function "oklch"`. Tailwind v4 emits its palette as CSS Color 4 `oklch()`, which html2canvas cannot parse, so generation aborted before any file was produced. The palette used by the app is now pinned to sRGB hex values in `src/index.css`.
- Cover page overflowed its A4 box, which made html2pdf emit a shifted/second page.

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
