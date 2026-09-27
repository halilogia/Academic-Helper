# 🏛️ Architecture & System Design - Academic Helper

## 📌 1. Project Overview
Academic Helper is a client-side React 19 web application for generating standard-compliant academic cover pages and bibliographies (APA 7, MLA 9, Chicago 17) with BibTeX/RIS export.

## 🛠️ 2. Technology Stack
- **Framework**: React 19 with TypeScript (`tsc --noEmit` in CI via `npm run typecheck`)
- **Bundler**: Vite
- **Styling**: Tailwind CSS v4 (palette pinned to sRGB hex, see §5)
- **PDF Export**: html2pdf.js (html2canvas + jsPDF)
- **Icons**: Lucide React
- **Storage**: Browser LocalStorage
- **Tests**: Vitest (unit, jsdom) + Playwright (visual / e2e, chromium)

## 📐 3. Component & Flow Architecture

```mermaid
flowchart TD
    App["App.tsx (state owner + orchestration)"] --> Header["Header.tsx (i18n, theme, actions)"]
    App --> Status["StatusMessage.tsx"]
    App --> Templates["TemplateManager.tsx (LocalStorage presets)"]
    App --> Citation["CitationHelper.tsx (style select + export)"]
    App --> Editor["DocumentEditor.tsx (InputField grid + logo upload)"]
    App --> Preview["DocumentPreview.tsx (#print-area A4 canvas)"]
    App --> Reset["ResetModal.tsx"]

    Citation --> Formats["citationFormats.ts (APA/MLA/Chicago + BibTeX/RIS)"]
    Citation --> Service["citationService.ts (DOI/ISBN lookup)"]
    Service --> CrossRef["CrossRef API / OpenLibrary API"]

    Preview --> PdfExport["html2pdf.js → html2canvas raster → jsPDF A4"]
    App --> Constants["constants/index.ts (storage keys, defaults, PDF options)"]
    App --> I18n["i18n.ts (tr/en dictionaries)"]
    App --> Form["useFormState.ts (useReducer form state)"]
```

## 📂 4. Project Directory Structure
```text
src/
├── App.tsx                       # All app state, handlers, html2pdf orchestration
├── main.tsx                      # React root mounting
├── i18n.ts                       # TranslationKeys + tr/en dictionaries
├── index.css                     # Tailwind v4 import, sRGB palette, print & #print-area rules
├── components/
│   ├── Header.tsx                # Language/theme toggles, reset, save template, download PDF
│   ├── DocumentEditor.tsx        # Left panel: form inputs + logo upload/reset
│   ├── InputField.tsx            # Reusable labelled input
│   ├── DocumentPreview.tsx       # #print-area: the exact element that gets rasterised
│   ├── CitationHelper.tsx        # DOI/ISBN input, output, style select, BibTeX/RIS buttons
│   ├── TemplateManager.tsx       # Save / load / delete cover presets (LocalStorage)
│   ├── StatusMessage.tsx         # Transient feedback banner
│   ├── ResetModal.tsx            # Confirmation modal for form reset
│   └── Icons.tsx                 # lucide-react re-exports
├── hooks/
│   └── useFormState.ts           # useReducer-based form state (no persistence)
├── services/
│   ├── citationService.ts        # DOI → CrossRef, ISBN → OpenLibrary
│   ├── citationFormats.ts        # APA 7 / MLA 9 / Chicago 17 + toBibTeX + toRis
│   └── __tests__/                # Vitest unit tests
├── constants/
│   └── index.ts                  # Storage keys, initial data, getPdfOptions()
└── types/
    └── index.ts                  # Language, CitationRecord, CitationStyle, FormData, ...
```

Test-time files live outside `src/`:
```text
e2e/
├── pdf-layout.spec.ts            # Playwright html2pdf drift guard
├── fixtures/logo.png             # local logo so html2canvas never hits the network
└── pdf-layout.spec.ts-snapshots/ # committed visual baseline
playwright.config.ts              # builds + `vite preview` on :4173, chromium project
vitest.config.ts                  # jsdom, src/**/*.{test,spec}.{ts,tsx}
```

## 🔒 5. Key Architecture Principles
1. **Zero Server Dependency**: 100% client-side operation; student data never leaves the browser. Only outbound calls are DOI/ISBN metadata lookups.
2. **Deterministic A4 Dimensions**: `#print-area` is sized in millimetres (`w-[210mm] h-[296mm]`, `py-[3cm] px-[2.5cm]`) and jsPDF is configured with `format: 'a4', unit: 'mm', margin: 0`, so the rasterised page maps 1:1 onto the sheet.
3. **html2canvas-safe colours**: html2canvas cannot parse CSS Color 4 `oklch()`, which is what Tailwind v4 emits by default. Every shade used by the app is therefore declared as sRGB hex in the `@theme` block of `index.css`. New colour utilities must be mirrored there or PDF export breaks.
4. **Graceful Font Fallback**: local `Times New Roman` first, then `Times`/`serif`, with a Google Fonts import as the network fallback.
5. **Guarded export**: the PDF pipeline is covered by a Playwright test that asserts the real geometry, a committed screenshot baseline, and the generated PDF (one page, A4 MediaBox). Regressions in CSS or the pdf options fail CI rather than a user's download.
6. **LocalStorage-only state**: `academicHelperTemplates`, `academicHelperLang`, `theme`. Form field values are intentionally not persisted.
