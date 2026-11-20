# 📜 Changelog & Roadmap - Academic Helper

Bu dosya tek kaynaktır: **yukarısı** ne yapıldığının dökümü, **aşağısı** hâlâ açık olan işlerin listesi. Tamamlanan her madde aşağıdan kalkar ve yukarıya yazılır; ayrı bir roadmap dosyası tutulmaz.

## [Unreleased]

### Changed
- **Minimal premium theme.** The UI now runs on semantic tokens (`--ah-canvas`,
  `--ah-surface`, `--ah-ink`, `--ah-accent`, …) declared as literal sRGB hex in
  `src/index.css` and mapped to Tailwind utilities through `@theme inline`. Warm
  paper canvas, graphite ink, a single pine accent, hairline borders; `.dark`
  overrides the same names, so the whole app re-themes in one place and the
  html2canvas palette contract still holds.
- **Typography split.** UI copy is sans-serif again; the serif stays where it
  belongs — the printed pages and the citation preview. The useless Google
  `Times New Roman` webfont import is gone.
- **Rebuilt layout.** A sticky app bar with exactly one primary action (PDF),
  a sectioned card stack, template chips instead of a panel, a calmer status
  line (no pulsing), and a reset dialog that also closes on a backdrop click.
  The preview now sits directly below the cover editor, not below every panel.
- **Default logo is bundled.** `public/bilecik-logo.jpg` replaces the Wikimedia
  hotlink, which 404s and made every cover show "Image Failed to Load"; a
  same-origin asset also removes the cross-origin wait during PDF export.
- **Validation feedback** goes through the existing `role="status"` live region
  instead of `window.alert`, for both the PDF guard and a rejected logo file.
- **Mobile:** the A4 sheet scrolls inside its card instead of widening the page,
  the logo row wraps, touch targets grow to 44px, and form fields render at
  ≥16px so iOS Safari no longer zooms on focus.
- **No theme flash:** an inline script applies `localStorage.theme` before the
  first paint.

### Added
- **MLA 9 and Chicago 17 citation styles** alongside APA 7, switchable at runtime from the citation panel.
- **BibTeX (`.bib`) and RIS (`.ris`) export** of the resolved record, ready for LaTeX / Zotero / Mendeley.
- **IEEE citation style** with reference numbering: `formatCitation(record, style, lang, index?)` prefixes `[n]` for IEEE when a list position is supplied, which is how the imported bibliography renders. *(closes the "Gelişmiş Kaynakça Formatları" item)*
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

- **Document language, separate from the interface language.** A selector in the header decides the language of the *cover and the exported document*: it drives the cover defaults on a new/reset document and picks the LaTeX `babel` package (`\selectlanguage{turkish}` / `\selectlanguage{english}`). A Turkish student can now work in an English interface and the other way round. Persisted under `academicHelperContentLang` and carried in the workspace snapshot and share links.
- **Keyboard-first controls:** the reset dialog is a real modal (`role="dialog"`, `aria-modal`, labelled and described) that takes focus on open, cycles Tab and Shift+Tab inside itself, closes on Escape and returns focus to the button that opened it.
- **Announced feedback:** the status banner is a permanent `role="status"` live region with `aria-atomic`, so a message that appears is actually announced instead of arriving together with its own container.
- **Reachable file pickers:** the logo, bibliography and workspace inputs are `sr-only` instead of `display: none`, so they can receive focus, and their labels show a focus ring through `has-[:focus-visible]`. A shared `FileInputButton` keeps the three of them consistent.
- Arrow keys, Home and End walk the imported bibliography list; the icon-only header controls carry `aria-label`s; a global `:focus-visible` outline is the backstop for anything that relies on the browser default.
- `e2e/accessibility.spec.ts` — 15 tests pinning the focus trap, the Escape/restore behaviour, the live region, the keyboard-reachable pickers, the arrow-key list navigation and the document language end to end.
- **Rich text abstract** (`RichTextEditor` + `src/services/richText.ts`): bold, italic, underline, bulleted and numbered lists, headings, quote, superscript/subscript and line breaks. The formatting survives all three outputs — the printed page, the LaTeX export (`\textbf`, `\emph`, `itemize`, …) and the snapshot — because every conversion works on the same sanitised subset.
- **An HTML allowlist sanitiser for the whole surface.** The abstract HTML ends up in the print stack, the LaTeX file and the share link, so it is reduced to a known subset (`sanitizeRichText`) before it is stored, rendered or converted. Scripts, event handlers, `javascript:` URLs, SVG and MathML are dropped; over-long input degrades to escaped plain text rather than being cut mid-tag.
- **Pasted markup is inserted as plain text.** A browser puts pasted HTML into the live DOM as it is, so an `onerror` payload would run before the value was ever sanitised; the toolbar is now the only way markup gets in.
- **Academic style checker** (`StyleChecker`): reports double spaces, spaces before punctuation, missing spaces after punctuation, repeated words, straight quotes, hyphens used as dashes, trailing whitespace and over-long sentences, each with an excerpt. The mechanical ones can be fixed in one click; a long sentence is only reported, because shortening it is the writer's call.
- **Smart reference scanner** (`ReferenceScanner` + `referenceParser.ts` + `pdfText.ts`): upload a PDF or paste a reference list and get citation records. It recognises the shapes produced by the styles the app already renders — APA, MLA, Chicago, Turabian, IEEE, Harvard and GB/T 7714 — and falls back to keeping the whole entry as a title rather than dropping it.
- **PDF text extraction in the browser.** `pdfjs-dist` is imported dynamically, so it never lands in the main bundle (a 431 kB lazy chunk plus a separate worker asset) and never runs under jsdom. The file is never uploaded anywhere.
- 52 new unit tests for the sanitiser, the LaTeX conversion, the style checker and the reference parser, plus `e2e/editor-scanner.spec.ts` (15 tests) and an `e2e/fixtures/references.pdf` with a real text layer.
- `src/i18n/en.ts` and `src/i18n/tr.ts` split out of `i18n.ts`, which had outgrown the 300-line lint ceiling.
- `BIBLIOGRAPHY_STYLES` maps each citation style to the `natbib` / `biblatex` style used by the LaTeX export (`iee` for IEEE, `unsrt` for the other numbered style, `plainnat` for the author-date ones) instead of the previous IEEE-or-plainnat guess.
- `citationFormats.ts` split into `citationAuthors.ts` (the per-style author-name rules) and `citationEntries.ts` (the per-style renderers), keeping every file under the 300-line lint ceiling; `citationFormats.ts` stays the public entry point.
- Style-specific expectations moved to `src/services/__tests__/citationStyles.test.ts`, and the numbered-style contract (`NUMBERED_STYLES`, `[n]` only when a list position is given) is now pinned by its own tests.
- LaTeX citation keys: `citeKey` is now shared by the BibTeX export and the LaTeX export, so a `\cite{ylmaz2021study}` resolves to the same entry. Write a key in the running text as `[@key]`, `@key` or `[key]` and the exporter turns it into `\cite{key}`; anything that is not a known key (a bracketed aside, an email address) is left alone. The panel lists the keys of the current library.
- **Bibliography as a companion `.bib` file:** the LaTeX panel can emit `\bibliographystyle` + `\bibliography{references}` instead of an inline `thebibliography`, and download `references.bib` alongside. The style follows the citation style (`iee` for IEEE, `plainnat` otherwise) and `natbib` is only loaded when there is something to cite.
- **CSL / BibLaTeX fields are preserved:** `date`, `eventdate`, `urldate`, `langid` and `shorttitle` survive an import and are written back out, with the short title prefixed to the full title the way biblatex expects. The RIS equivalents (`LA`, `Y2`, `DA`) are read as well. Duplicate citation keys are de-duplicated instead of producing invalid BibTeX.
- Multi-page documents: optional abstract and table-of-contents sheets are printed after the cover, each on its own A4 page, and the live preview shows the whole stack.
- **LaTeX export** (`src/services/latexExport.ts`): the cover, abstract, table of contents and bibliography compile into one `academic-helper.tex` with a preamble that mirrors the printed layout (A4, 3 cm / 2.5 cm margins, `newtxtext`, centred section headings). Turkish characters are written as LaTeX macros and the specials are escaped. Copy to clipboard or download.
- **Account-free sync** (`src/services/syncService.ts`): the whole setup (form, language, theme, templates, abstract, contents, imported bibliography) is exported as an `.ahelper.json` snapshot or carried inside a `#w=<base64url>` share link. Embedded logo data URLs are dropped from links so the URL stays usable, and the fragment is consumed on load so a reload does not re-apply it. Snapshots are read tolerantly: an unreadable file is reported and the current document is left untouched.
- `ExportPanel` and `ExtraPages` components, plus `useDocumentPages`, `usePdfExport` and `useTransfer` hooks, so `App.tsx` stays a composition root.
- 40 new unit tests for the LaTeX exporter, the sync service and the html2pdf options (`src/services/__tests__/latexExport.test.ts`, `syncService.test.ts`, `src/__tests__/pdfOptions.test.ts`).
- `e2e/export-sync.spec.ts` — LaTeX download (asserting the generated source), JSON snapshot round trip, rejection of an unreadable snapshot, and a full share-link round trip across two browser contexts.
- Multi-page e2e coverage: the PDF page count must equal the number of `.ah-page` elements, and every sheet must keep the A4 geometry without overflowing.
- `TranslationKeys` moved to `src/types/i18n.ts` so the dictionaries stay under the 300-line lint ceiling.

### Changed
- The cover is now one `.ah-page` among a `#print-stack` of pages; the A4 geometry moved out of Tailwind classes into `.ah-page` in `index.css`, next to the explanation html2pdf needs.
- Sheets are separated with an `outline` instead of a flex `gap`, and `getPdfOptions().html2canvas.onclone` collapses any residual spacing in html2canvas' clone.
- Documentation refreshed against the real source tree: `ARCHITECTURE.md`, `ARCHITECTURE_AUTO_GENERATED.md`, `docs/KNOWLEDGE.md` and `README.md`.

### Fixed
- **A blank page at the end of a multi-page PDF.** html2pdf measures the container's height on the live element, so the preview's 24px flex gap counted as a fourth sheet once an abstract and a contents page were enabled. The stack is now flush.
- `\bibitem` entries no longer repeat the author name as a label, and no longer emit a double comma between the year and the page range.
- `Ğ` was missing from the LaTeX Turkish-character map and was emitted raw, which would not compile.
- LaTeX `\&`-style escapes in a BibTeX title are no longer flagged as a useless escape by the linter.

### Notes
`[Unreleased]` closes v1.1.0, v1.2.0 and v2.0.0 in full, plus the LaTeX citation keys, the CSL / BibLaTeX field support, the Harvard / Turabian / GB-T 7714 styles, the accessibility pass, the separate document language, the rich text abstract with the style checker, and the smart reference scanner. The remaining work is listed under [🗺️ Roadmap](#-roadmap) at the bottom of this file.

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

---

## 🗺️ Roadmap

Buradaki maddeler **henüz yapılmamış** işlerdir; tamamlananlar yukarıdaki sürüm notlarına taşınır ve buradan silinir.

Durum: `main` — 1.0.0 yayınlandı; v1.1.0, v1.2.0 ve v2.0.0 kapandı, aşağıdaki maddeler açık.

### 🔧 Yeni Adaylar

- [ ] **Kaynakça listesi düzenleme:** İçe aktarılan kayıtlar üzerinde arama, sıralama ve tek kaydı silme; toplu dışa aktarımda yalnızca seçili kayıtlar.
- [ ] **Yerleşim varyantları:** Farklı kenar boşluğu / hizalama seçenekleri, logo yerleşimi varyantları, sayfa numaralandırma.
- [ ] **İçindekiler otomatik doldurma:** Başlıklardan ve eklenen bölümlerden sayfa numaralarını hesaplama.
- [ ] **Kaynak tarayıcıyı genişletme:** Tarayıcı şu an APA/MLA/Chicago/Turabian/IEEE/Harvard/GB-T 7714 kalıplarını tanıyor; sütunlu ve çok dilli kaynakça listeleri için iyileştirme.

### 📌 Karar Notları

- **Bulut senkronizasyonu bilinçli olarak hesapsız bırakıldı.** Uygulama sunucusuz çalışıyor ve mimari ilkesi veriyi tarayıcıdan çıkarmamak. Cihazlar arası taşıma JSON dosyası ve link ile çözülüyor. Gerçek bir hesap/veritabanı katmanı istenirse bu, mimari bir karar ve ayrı bir sürüm olmalı.
- **Kaynak tarayıcı yerelde çalışıyor, "AI" yok.** `pdfjs-dist` ile metin çıkarılıyor ve kalıp tanıma yapılıyor; hiçbir istek dışarı çıkmıyor, anahtar saklanmıyor. Bu, sunucusuz ilkenin bir sonucu ve kasıtlı bir seçim.
- **Çoklu sayfa desteği elle içerikli.** Özet ve içindekiler metni kullanıcı giriyor; özet artık zengin metin destekliyor, ancak tam bir belge düzenleyicisi yok.
- **Arayüz dili ile belge dili ayrıdır.** `academicHelperLang` arayüzü, `academicHelperContentLang` kapağı ve dışa aktarılan `.tex` dosyasını yönetir. Belge dili yalnızca sıfırlama/yeni belge varsayılanlarını ve LaTeX `babel` paketini etkiler; yazılmış içeriği değiştirmez.
