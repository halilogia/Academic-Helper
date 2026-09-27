# 🏛️ Architecture & System Design - Academic Helper

## 📌 1. Project Overview
Academic Helper is a client-side React 19 web application for generating standard-compliant academic cover pages and bibliographies (APA 7, MLA 9, Chicago 17, IEEE) with BibTeX/RIS import and export.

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
    App --> Editor["DocumentEditor.tsx (InputField grid, logo, university preset)"]
    App --> Preview["DocumentPreview.tsx (#print-area A4 canvas)"]
    App --> Reset["ResetModal.tsx"]

    App --> CiteHook["useCitation.ts (record, style, imported library, exports)"]
    CiteHook --> Formats["citationFormats.ts (APA/MLA/Chicago/IEEE + BibTeX/RIS)"]
    CiteHook --> Service["citationService.ts (DOI/ISBN lookup)"]
    CiteHook --> ImportSvc["importService.ts (BibTeX/RIS parsers)"]
    Service --> CrossRef["CrossRef API / OpenLibrary API"]
    App --> Presets["constants/universityPresets.ts"]
    App --> Constants["constants/index.ts (storage keys, defaults, PDF options)"]
    App --> I18n["i18n.ts (tr/en dictionaries)"]
    App --> Form["useFormState.ts (useReducer form state)"]

    Preview --> PdfExport["html2pdf.js → html2canvas raster → jsPDF A4"]
```

## 📂 4. Project Directory Structure
```text
src/
├── App.tsx                       # App state, handlers, html2pdf orchestration
├── main.tsx                      # React root mounting
├── i18n.ts                       # TranslationKeys + tr/en dictionaries
├── index.css                     # Tailwind v4 import, sRGB palette, print & #print-area rules
├── components/
│   ├── Header.tsx                # Language/theme toggles, reset, save template, download PDF
│   ├── DocumentEditor.tsx        # Form inputs, logo upload/reset, university preset picker
│   ├── InputField.tsx            # Reusable labelled input
│   ├── DocumentPreview.tsx       # #print-area: the exact element that gets rasterised
│   ├── CitationHelper.tsx        # DOI/ISBN input, output, style select, single-record export
│   ├── CitationImport.tsx        # .bib/.ris upload, rendered bibliography list, bulk export
│   ├── TemplateManager.tsx       # Save / load / delete cover presets (LocalStorage)
│   ├── StatusMessage.tsx         # Transient feedback banner
│   ├── ResetModal.tsx            # Confirmation modal for form reset
│   └── Icons.tsx                 # lucide-react re-exports
├── hooks/
│   ├── useFormState.ts           # useReducer-based form state (no persistence)
│   └── useCitation.ts            # Citation record, style, imported library, export handlers
├── services/
│   ├── citationService.ts        # DOI → CrossRef, ISBN → OpenLibrary
│   ├── citationFormats.ts        # APA 7 / MLA 9 / Chicago 17 / IEEE + toBibTeX + toRis
│   ├── importService.ts          # BibTeX / RIS readers + LaTeX cleanup
│   └── __tests__/                # Vitest unit tests for the three services
├── constants/
│   ├── index.ts                  # Storage keys, initial data, getPdfOptions()
│   └── universityPresets.ts      # Ready-made university name + city presets
├── types/
│   └── index.ts                  # Language, CitationRecord, CitationStyle, FormData, ...
└── __tests__/
    └── palette.test.ts           # Guards the html2canvas-compatible Tailwind palette
```

Test-time files live outside `src/`:
```text
e2e/
├── pdf-layout.spec.ts            # html2pdf drift guard: geometry, visual baseline, real PDF
├── citation-workflow.spec.ts     # .bib import, style switching, bulk export, university preset
├── fixtures/logo.png             # local logo so html2canvas never hits the network
├── fixtures/refs.bib             # BibTeX sample library
└── pdf-layout.spec.ts-snapshots/ # committed visual baseline (win32)
playwright.config.ts              # builds + `vite preview` on :4173, chromium project
vitest.config.ts                  # jsdom, src/**/*.{test,spec}.{ts,tsx}
.github/workflows/ci.yml         # typecheck + lint + unit + e2e on every push/PR
```

## 🔒 5. Key Architecture Principles
1. **Zero Server Dependency**: 100% client-side operation; student data never leaves the browser. Only outbound calls are DOI/ISBN metadata lookups.
2. **Deterministic A4 Dimensions**: `#print-area` is `210mm × 1122px`. The height is a whole-pixel value on purpose — html2pdf.js floors the page box to `Math.floor(297 × 96 / 25.4) = 1122px` while the element keeps its fractional `1122.52px`, and that half-pixel overshoot makes it slice off a second, blank page. jsPDF is configured with `format: 'a4', unit: 'mm', margin: 0`, so the rasterised page maps onto a real A4 sheet.
3. **html2canvas-safe colours**: html2canvas cannot parse CSS Color 4 `oklch()`, which is what Tailwind v4 emits by default. Every shade used by the app is declared as sRGB hex in the `@theme` block of `index.css`, and `src/__tests__/palette.test.ts` fails if a colour utility appears without a matching hex override — so PDF export cannot silently break again.
4. **Graceful Font Fallback**: local `Times New Roman` first, then `Times`/`serif`, with a Google Fonts import as the network fallback.
5. **Guarded export**: the PDF pipeline and the citation workflow are covered by Playwright tests that assert the real geometry, a committed screenshot baseline, the generated PDF (one page, A4 MediaBox) and the actual downloaded file contents. Regressions fail CI rather than a user's download.
6. **LocalStorage-only state**: `academicHelperTemplates`, `academicHelperLang`, `theme`. Form field values are intentionally not persisted.
