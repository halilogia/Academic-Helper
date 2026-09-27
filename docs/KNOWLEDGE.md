# 🧠 Knowledge Base - Academic Helper

## 📐 Academic Standards & Formatting
- **Typography Hierarchy** (applied in `DocumentPreview.tsx`):
  - Institution / title block: `16pt` bold.
  - Assignment subject: `14pt` bold.
  - Assignment type, student, advisor, city/year: `12pt` regular.
- **Font**: `Times New Roman` → `Times` → `serif` (declared in `src/index.css`); a Google Fonts import acts as the network fallback.
- **Page box**: `#print-area` is `210mm × 296mm` with `3cm` vertical and `2.5cm` horizontal padding. jsPDF writes a real A4 sheet (`297mm`) at `margin: 0`, so the ~1 mm difference is absorbed as a ~0.3 % scale.
- **Validation before export**: subject must be non-default and student name/number must differ from the placeholders, otherwise the download is rejected with an alert.

## ⚙️ Technical Gotchas
- **`oklch()` breaks html2canvas.** Tailwind v4 emits its default palette as CSS Color 4 `oklch()`. html2canvas (inside html2pdf.js) throws `Attempting to parse an unsupported color function "oklch"` and the PDF is never produced. Every colour shade the app uses is therefore redeclared as sRGB hex in the `@theme` block of `src/index.css`. **Adding a new Tailwind colour utility without a hex mirror silently breaks PDF export.**
- **html2pdf.js scaling**: `html2canvas.scale` is clamped to `2` in `getPdfOptions()` for print resolution without inflating the file.
- **Drift is an overflow problem**: if `#print-area` content exceeds the page box, html2pdf emits a shifted or extra page. Long values must wrap (`break-words`), never `shrink-0`+clip.
- **Fonts and images block the raster**: the default logo points at a remote host, so html2canvas can stall or taint the canvas. Tests use the local `e2e/fixtures/logo.png`.
- **LocalStorage keys** (see `src/constants/index.ts`):
  - `academicHelperTemplates`: JSON array of saved cover templates.
  - `academicHelperLang`: UI language preference (`tr` or `en`).
  - `theme`: `light` or `dark`.
  - Cover form field values are **not** persisted.
- **Metadata APIs**: DOI input is routed to CrossRef, ISBN-10/13 to OpenLibrary; anything else is rejected as an invalid format.

## 🧪 Testing
- `npm test` — Vitest (jsdom) over `src/**/*.{test,spec}.{ts,tsx}`; pure-function focus on `citationFormats.ts` and `citationService.ts`.
- `npm run test:e2e` — Playwright builds the app and serves it with `vite preview` on port 4173. The spec asserts A4 geometry, no overflow, a committed screenshot baseline, and that the downloaded PDF is a single A4 page.
- `npm run test:all` — typecheck → lint → unit → e2e. This is the gate to run before pushing.
- When port 4173 is already taken, kill the listener first: Playwright reuses an existing server and would then serve a **stale `dist`**.
- Regenerate the visual baseline only for intentional design changes: `npx playwright test --update-snapshots`.
