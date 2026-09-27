# 📜 Changelog - Academic Helper

All notable changes to the Academic Helper project will be documented in this file.

## [Unreleased]

### Added
- **MLA 9 and Chicago 17 citation styles** alongside APA 7, switchable at runtime from the citation panel. *(completes the "Gelişmiş Kaynakça Formatları" item of the old v1.1.0 roadmap, except IEEE — see Roadmap)*
- **BibTeX (`.bib`) and RIS (`.ris`) export** of the resolved record, ready for LaTeX / Zotero / Mendeley. *(completes the export half of the old "BibTeX & RIS İçe/Dışa Aktarım" item; import is still open — see Roadmap)*
- Structured `CitationRecord` / `CitationAuthor` model; all formatting and serialisation logic extracted into `src/services/citationFormats.ts`, leaving `citationService.ts` responsible only for DOI/ISBN metadata resolution.
- Runtime style selector and BibTeX/RIS download buttons in `CitationHelper`, with `tr`/`en` strings for all new labels.
- Vitest unit suite (25 cases) covering the APA/MLA/Chicago formatters, the HTML/plain-text helpers, BibTeX/RIS serialisation and the CrossRef/OpenLibrary routing.
- Playwright end-to-end suite (`e2e/pdf-layout.spec.ts`) acting as a guard against html2pdf.js page drift: exact A4 geometry, no internal overflow, long-value wrapping, a committed visual baseline, and an assertion on the produced PDF itself (single page, A4 MediaBox 595.28 × 841.89 pt).
- New npm scripts: `typecheck`, `test`, `test:watch`, `test:coverage`, `test:e2e`, `test:all`.
- Committed visual baseline `e2e/pdf-layout.spec.ts-snapshots/print-area-a4-chromium-win32.png` and a local logo fixture so the export never depends on a third-party host.

### Changed
- Cover sections use `break-words` so long university / subject values wrap instead of overflowing the A4 box.
- Documentation refreshed against the real source tree: `ARCHITECTURE.md`, `ARCHITECTURE_AUTO_GENERATED.md`, `docs/KNOWLEDGE.md` and `README.md`.

### Fixed
- **PDF export was completely broken:** `Error: Attempting to parse an unsupported color function "oklch"`. Tailwind v4 emits its palette as CSS Color 4 `oklch()`, which html2canvas cannot parse, so generation aborted before any file was produced. The palette used by the app is now pinned to sRGB hex values in the `@theme` block of `src/index.css`.
- The cover overflowed its A4 box, which made html2pdf emit a shifted or extra page.
- `test.info().outputPath` was called as a property instead of a function in the PDF e2e test.
- `citationService.ts` no longer relies on `any` for the CrossRef payload.

### Roadmap
Carried over from the previous roadmap into the rewritten [ROADMAP.md](ROADMAP.md): IEEE style, `.bib`/`.ris` **import**, university template presets, multi-page documents, cloud sync, LaTeX export, rich-text editor, AI reference parser.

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
