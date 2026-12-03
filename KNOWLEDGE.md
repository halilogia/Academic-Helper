# 🧠 KNOWLEDGE.md — Academic Helper

Architecture invariants, formatting standards, hard-won gotchas, and working conventions for this repository.
This file is the single, comprehensive knowledge base for both human contributors and AI agents.

---

## 1. System Overview

- **100% Client-Side:** React 19 + TypeScript application bundled with Vite. No backend, no databases, no user accounts.
- **Dual Capability Shell:**
  1. *A4 Cover & Multi-page Document Generator:* Precise academic formatting, typography hierarchy, and deterministic PDF export.
  2. *Citation & Bibliography Workbench:* Full lifecycle management across 7 styles (APA 7, MLA 9, Chicago 17, IEEE, Harvard, Turabian, GB/T 7714).
- **Zero-Server Sync:** State is serialized into `.ahelper.json` workspace snapshots or `#w=<base64url>` URL fragments. Embedded logo data URLs are stripped from links to maintain URL length limits.
- **External Network Bound:** The only outbound HTTP requests permitted are DOI resolution via CrossRef and ISBN resolution via OpenLibrary.
- **Architecture Pattern:** `App.tsx` serves strictly as the composition root; domain logic lives in `components/`, `hooks/`, and `services/`.

---

## 2. Academic Standards & Typography Hierarchy

- **Typography Hierarchy (DocumentPreview):**
  - Institution & Title Block: `16pt` bold
  - Assignment Subject: `14pt` bold
  - Metadata Block (Type, Student Name/ID, Advisor, City & Year): `12pt` regular
- **Font Stack:** `Times New Roman` → `Times` → `serif` (configured via `@theme` in `src/index.css`). Google Fonts serves as a fallback.
- **Validation Before Export:** Subject must be non-default and student credentials must differ from placeholders; invalid states trigger an accessible alert rather than downloading broken PDFs.

---

## 3. Architecture Invariants

1. **A4 is a Fixed Pixel Box:** Every page element is `.ah-page` dimensioned at `210mm × 1122px` (padding: `3cm` vertical, `2.5cm` horizontal). Never size page heights in `mm` (see Gotchas).
2. **The Print Stack is Flush:** `#print-stack` may not add vertical gaps between sheets. Pages are visually separated using `outline`, never `margin` or `gap`, because html2pdf counts container layout height to calculate page count.
3. **PDF Output Uses sRGB Hex Only:** Tailwind CSS v4 emits `oklch()`, which breaks html2canvas. Every color utility has a hex mirror declared in the `@theme` block of `src/index.css`, strictly enforced by `src/__tests__/palette.test.ts`.
4. **Deterministic Scale Clamping:** `html2canvas.scale` is clamped to `2` in `getPdfOptions()` for crisp 300 DPI print output without inflating file size.
5. **One Citation Key Everywhere:** `citeKey()` in `citationFormats.ts` is the single source for `.bib`, `\bibitem{}`, and `\cite{}`. It strips leading stop words (e.g., "A Study..." becomes `...2021study`).
6. **Sanitize HTML at Every Boundary:** Abstract HTML reaches the DOM, LaTeX export, and share links. Only `sanitizeRichText` may process it (enforced allowlist, JavaScript protocols stripped).
7. **Pasting Inserts Plain Text:** `RichTextEditor` intercepts paste events and inserts `text/plain` to prevent un-sanitized browser markup injection into `contenteditable`.
8. **Interface Language ≠ Document Language:** `academicHelperLang` controls UI strings and `<html lang>`; `academicHelperContentLang` drives cover defaults and the LaTeX `babel` package. Switching language never overwrites typed text.
9. **Tolerant Snapshots:** `deserializeWorkspace` gracefully recovers from partial data and rejects only corrupt files without resetting the active session.
10. **Accessibility Contract:** Reset dialog features focus trap and restore; status announcements use permanent `role="status"` live regions; file inputs use `sr-only` (never `display:none`).

---

## 4. Critical Gotchas & Failure Modes

- **1122px Height is Deliberate:** html2pdf computes A4 height via `Math.floor(297 × 96 / 25.4) = 1122px`. Using CSS `297mm` evaluates to `1122.52px`; the 0.52px subpixel overshoot causes html2pdf to generate a blank extra page.
- **Overflow Causes Page Drift:** Long titles, URLs, and DOIs must wrap (`break-words`). Using `shrink-0` or overflow clipping shifts content across physical sheet boundaries.
- **Stale Logo `onError` Race Condition:** The logo `<img>` is keyed by `src`, and error states are cleared only after file completion; otherwise, previous broken URLs erroneously flip newly uploaded valid images to error state.
- **`richTextToPlainText` vs `richTextToRawText`:** The style checker requires `richTextToRawText`; the collapsing plain-text variant conceals double spaces and trailing blanks.
- **PDF Text Extraction Line Breaks:** `splitReferenceList` provides a single-line fallback matching `[Surname + Initials + Year]`. Glued DOIs keep records joined rather than losing data.
- **Dynamic pdf.js Chunking:** `pdfjs-dist` is dynamically imported in `pdfText.ts` (~430 KB lazy chunk) to keep it out of the main bundle and jsdom unit tests.
- **LaTeX Escaping & Conversion Order:** Straight quotes are converted first, specials second, Turkish character macros (`ş` → `\c{s}`, `İ` → `\.{I}`, `ğ` → `\u{g}`) last. `applyCiteKeys` runs after escaping so `\cite{...}` braces survive.
- **Cite Only Loaded Keys:** `[@key]` and `\cite{key}` substitutions occur only when the key is indexed in the current library; unmatched syntax is preserved literally.
- **Numbered Citation Styles:** IEEE and GB/T 7714 prefix numbers (`[n]`) exclusively via `NUMBERED_STYLES` when a list index is provided. New numbered styles belong in the registry, not the formatter.
- **File Input Testing Selectors:** Logo upload, bibliography import, and workspace upload require explicit `data-testid` attributes to prevent brittle CSS type selectors.
- **Port 4173 Stale Preview:** If port 4173 is already running from a previous preview session, Playwright may serve stale assets. Terminate stale processes before running e2e.

---

## 5. LocalStorage Schema

| Key | Description | Persisted? |
| :--- | :--- | :--- |
| `academicHelperTemplates` | JSON array of saved cover templates | Yes |
| `academicHelperLang` | UI locale preference (`tr` / `en`) | Yes |
| `academicHelperContentLang` | Document / Cover locale (`tr` / `en`) | Yes |
| `theme` | Color scheme (`light` / `dark`) | Yes |
| *Form Inputs* | Real-time cover values (student name, title, etc.) | **No** (ephemeral for privacy) |

---

## 6. Testing & Quality Verification

- **Unit Testing:** `npm test` runs Vitest over services, color palette guards, and html2pdf configuration assertions.
- **End-to-End Testing:** `npm run test:e2e` executes Playwright on port 4173 (`vite preview`):
  - `pdf-layout.spec.ts`: Validates A4 geometry, zero overflow, and screenshot baselines.
  - `citation-workflow.spec.ts`: Tests BibTeX/RIS import, style transformations, and bulk exports.
  - `export-sync.spec.ts`: Verifies LaTeX generation, JSON snapshots, and `#w=` share-link round trips.
- **Full Verification Suite:** `npm run test:all` executes typecheck → lint → unit tests → e2e tests.
- **Visual Baseline:** Windows Chromium baseline (`print-area-a4-chromium-win32.png`). Update only on intentional design shifts via `npx playwright test --update-snapshots`.

---

## 7. Development Conventions

- **File Limits:** Maximum 300 non-blank lines per TypeScript file (enforce Single Responsibility Principle); documentation files remain under 200 lines.
- **Localization:** All user-facing copy must be added to both `src/i18n/tr.ts` and `src/i18n/en.ts`, typed via `TranslationKeys`.
- **Git Practices:** Additive, non-destructive commits only. Destructive actions (`git reset --hard`, `git clean -fd`, `git push --force`) are prohibited.
