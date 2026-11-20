# 🏛️ Architecture & System Design - Academic Helper

## 📌 1. Project Overview
Academic Helper is a client-side React 19 web application for generating standard-compliant academic cover pages and bibliographies (APA 7, MLA 9, Chicago 17, IEEE, Harvard, Turabian, GB/T 7714) with BibTeX/RIS import and export, LaTeX output and a multi-page print pipeline.

## 🛠️ 2. Technology Stack
- **Framework**: React 19 with TypeScript (`tsc --noEmit` in CI via `npm run typecheck`)
- **Bundler**: Vite
- **Styling**: Tailwind CSS v4 (palette pinned to sRGB hex, see §5)
- **PDF Export**: html2pdf.js (html2canvas + jsPDF)
- **Icons**: Lucide React
- **Storage**: Browser LocalStorage
- **Tests**: Vitest (unit, jsdom) + Playwright (visual / e2e, chromium)
- **CI**: GitHub Actions (`.github/workflows/ci.yml`) running `typecheck` → `lint` → unit → e2e

## 📐 3. Component & Flow Architecture

```mermaid
flowchart TD
    App["App.tsx (state owner + orchestration)"] --> Header["Header.tsx (i18n, theme, actions)"]
    App --> Status["StatusMessage.tsx"]
    App --> Templates["TemplateManager.tsx (LocalStorage presets)"]
    App --> Citation["CitationHelper.tsx (style select + export)"]
    App --> Import["CitationImport.tsx (.bib/.ris list + bulk export)"]
    App --> Scanner["ReferenceScanner.tsx (PDF / paste to records)"]
    App --> Editor["DocumentEditor.tsx (InputField grid, logo, university preset)"]
    App --> Pages["ExtraPages.tsx (abstract + table of contents)"]
    App --> Transfer["ExportPanel.tsx (LaTeX + workspace sync)"]
    App --> Preview["DocumentPreview.tsx (#print-stack of .ah-page sheets)"]
    App --> Reset["ResetModal.tsx"]

    App --> CiteHook["useCitation.ts (record, style, imported library, exports)"]
    App --> PagesHook["useDocumentPages.ts (abstract, toc)"]
    App --> PdfHook["usePdfExport.ts (validation, filename, html2pdf)"]
    App --> TransferHook["useTransfer.ts (LaTeX, JSON, share link)"]
    CiteHook --> Formats["citationFormats.ts (style registry, citeKey, BibTeX/RIS)"]
    CiteHook --> Entries["citationEntries.ts (per-style renderers)"]
    CiteHook --> Authors["citationAuthors.ts (per-style author rules)"]
    CiteHook --> Service["citationService.ts (DOI/ISBN lookup)"]
    CiteHook --> Parser["referenceParser.ts (reference list to records)"]
    App --> PdfText["pdfText.ts (dynamic pdf.js, text only)"]
    Parser --> PdfText
    CiteHook --> ImportSvc["importService.ts (BibTeX/RIS parsers)"]
    Service --> CrossRef["CrossRef API / OpenLibrary API"]
    TransferHook --> Latex["latexExport.ts (cover/abstract/toc/bibliography)"]
    TransferHook --> Sync["syncService.ts (snapshot + share link)"]
    App --> Presets["constants/universityPresets.ts"]
    App --> Constants["constants/index.ts (storage keys, defaults, PDF options)"]
    App --> I18n["i18n.ts (tr/en dictionaries)"]
    App --> Form["useFormState.ts (useReducer form state)"]

    Preview --> PdfExport["html2pdf.js → html2canvas raster → jsPDF A4 (N pages)"]
```

## 📂 4. Project Directory Structure
```text
src/
├── App.tsx                       # App state and composition
├── main.tsx                      # React root mounting
├── i18n.ts                       # tr/en dictionaries
├── i18n/                          # en.ts / tr.ts dictionaries
├── index.css                     # Tailwind import, sRGB palette, print & .ah-page rules
├── components/
│   ├── Header.tsx                # Language/theme toggles, reset, save template, download PDF
│   ├── DocumentEditor.tsx        # Form inputs, logo upload/reset, university preset picker
│   ├── InputField.tsx            # Reusable labelled input
│   ├── ExtraPages.tsx         # Abstract + table-of-contents settings
│   ├── RichTextEditor.tsx     # contenteditable editor; pastes as plain text
│   ├── StyleChecker.tsx       # Objective style findings + one-click mechanical fixes
│   ├── ReferenceScanner.tsx   # PDF or pasted reference list → citation records
│   ├── DocumentPreview.tsx       # #print-stack: one .ah-page per printed sheet
│   ├── CitationHelper.tsx        # DOI/ISBN input, output, style select, single-record export
│   ├── CitationImport.tsx        # .bib/.ris upload, rendered bibliography list, bulk export
│   ├── ExportPanel.tsx           # LaTeX copy/download + workspace export/import/share link
│   ├── FileInputButton.tsx       # Keyboard-reachable file picker used by all three uploads
│   ├── TemplateManager.tsx       # Save / load / delete cover presets (LocalStorage)
│   ├── StatusMessage.tsx         # Permanent live region for transient feedback
│   ├── ResetModal.tsx            # Modal dialog: focus trap, Escape, focus restore
│   └── Icons.tsx                 # lucide-react re-exports
├── hooks/
│   ├── useFormState.ts           # useReducer-based form state (no persistence)
│   ├── useCitation.ts            # Citation record, style, imported library, export handlers
│   ├── useDocumentPages.ts       # Abstract + table-of-contents state
│   ├── usePdfExport.ts           # Validation, file name, html2pdf call
│   ├── useTemplates.ts           # Cover presets (LocalStorage)
│   └── useTransfer.ts            # LaTeX source, bibliography mode, workspace snapshot, share link
├── services/
│   ├── citationService.ts        # DOI → CrossRef, ISBN → OpenLibrary
│   ├── citationFormats.ts        # Style registry, numbered styles, citeKey, toBibTeX/toRis
│   ├── citationEntries.ts        # Per-style article/book renderers
│   ├── citationAuthors.ts        # Per-style author-name rules and text helpers
│   ├── importService.ts          # BibTeX / RIS readers, LaTeX cleanup, CSL/BibLaTeX fields
│   ├── richText.ts               # HTML allowlist, LaTeX/plain conversion, style checker
│   ├── referenceParser.ts        # Reference list → records, heuristic and local
│   ├── pdfText.ts                # Browser-only PDF text extraction (dynamic pdf.js)
│   ├── latexExport.ts            # Cover / abstract / TOC / bibliography → compilable .tex
│   ├── syncService.ts            # Workspace snapshot, JSON + base64url share link
│   └── __tests__/                # Vitest unit tests for the services
├── constants/
│   ├── index.ts                  # Storage keys, initial data, getPdfOptions()
│   └── universityPresets.ts      # Ready-made university name + city presets
├── types/
│   ├── index.ts                  # Language, CitationRecord, Workspace, FormData, ...
│   └── i18n.ts                   # TranslationKeys
└── __tests__/
    ├── palette.test.ts           # Guards the html2canvas-compatible Tailwind palette
    └── pdfOptions.test.ts        # Guards the html2pdf page-slicing contract
```

Test-time files live outside `src/`:
```text
e2e/
├── pdf-layout.spec.ts            # Drift guard + multi-page page-count assertions
├── citation-workflow.spec.ts     # .bib import, style switching, bulk export, university preset
├── export-sync.spec.ts           # LaTeX download, JSON snapshot, share-link round trip
├── accessibility.spec.ts         # Focus trap, live region, keyboard walk, document language
├── editor-scanner.spec.ts        # Rich text abstract, style checker, reference scanner
├── fixtures/logo.png             # local logo so html2canvas never hits the network
├── fixtures/refs.bib             # BibTeX sample library
├── fixtures/references.pdf       # PDF with a real text layer for the scanner test
└── pdf-layout.spec.ts-snapshots/ # committed visual baseline (win32)
playwright.config.ts              # builds + `vite preview` on :4173, chromium project
vitest.config.ts                  # jsdom, src/**/*.{test,spec}.{ts,tsx}
.github/workflows/ci.yml         # typecheck + lint + unit + e2e on every push/PR
```

## 🔒 5. Key Architecture Principles
1. **Zero Server Dependency**: 100% client-side operation; student data never leaves the browser. The only outbound calls are DOI/ISBN metadata lookups. "Sync" is a portable snapshot — a JSON file or a URL fragment — rather than an account and a backend.
2. **Deterministic A4 Dimensions**: every sheet is a `.ah-page` of `210mm × 1122px`. The height is a whole-pixel value on purpose — html2pdf.js floors the page box to `Math.floor(297 × 96 / 25.4) = 1122px` while the element keeps its fractional `1122.52px`, and that half-pixel overshoot makes it slice off a second, blank page.
3. **The print stack is flush**: html2pdf measures the container height to decide how many sheets to emit, so nothing may add height between the pages — not even the preview's spacing. The sheets are separated with `outline`, and `getPdfOptions().html2canvas.onclone` collapses any spacing as a second line of defence. The e2e suite asserts the PDF page count equals the number of `.ah-page` elements.
4. **html2canvas-safe colours**: html2canvas cannot parse CSS Color 4 `oklch()`, which is what Tailwind v4 emits by default. Every shade used by the app is declared as sRGB hex in the `@theme` block of `index.css`, and `src/__tests__/palette.test.ts` fails if a colour utility appears without a matching hex override.
5. **Graceful Font Fallback**: local `Times New Roman` first, then `Times`/`serif`, with a Google Fonts import as the network fallback.
6. **Guarded export**: the PDF pipeline, the citation workflow and the export/sync panel are covered by Playwright tests that assert the real geometry, a committed screenshot baseline, the generated PDF (page count + A4 MediaBox) and the actual downloaded file contents. Regressions fail CI rather than a user's download.
7. **One citation key everywhere**: `citeKey()` in `citationFormats.ts` produces the key for the `.bib` entry, the `\bibitem{}` and the `\cite{}`, so the LaTeX document and the exported library can never drift apart. Keys written in the running text (`[@key]`, `@key`, `[key]`) are substituted after LaTeX escaping, and only keys that exist in the library are replaced.
8. **Snapshots are tolerant by design**: `deserializeWorkspace` fills gaps and rejects only what is unreadable, so a setup file from an older build (or hand-edited) still imports whatever it can. An unreadable file leaves the current document untouched.
9. **LocalStorage-only state**: `academicHelperTemplates`, `academicHelperLang`, `academicHelperContentLang`, `theme`. Form field values are intentionally not persisted.
10. **Two languages, two jobs**: the UI language (`academicHelperLang`) only translates labels and sets `<html lang>`; the document language (`academicHelperContentLang`) fills the cover defaults for a new document and selects the LaTeX `babel` package. Switching it never rewrites text the student has already typed.
11. **Keyboard and screen-reader contract**: the reset dialog traps focus and restores it, the status banner is a permanent live region, file pickers are `sr-only` (not `display: none`) so they can be focused, and a global `:focus-visible` outline backstops every control. `e2e/accessibility.spec.ts` pins all of it.
