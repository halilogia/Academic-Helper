# 📜 Tasks Log (Görev Arşivi)

> Bu dosya Task Inspector & GravityGuard Task Archiver tarafından yönetilir.
> tasks.md dosyasının şişmesini önlemek için tamamlanan görevler buraya aktarılır.

## [2026-11-20]
- [x] React 19 + TypeScript + Vite rewrite from the monolithic prototype.
- [x] Live A4 cover preview with the 16 / 14 / 12 pt academic hierarchy.
- [x] PDF export through html2pdf.js with deterministic A4 geometry.
- [x] DOI (CrossRef) and ISBN (OpenLibrary) metadata resolution.
- [x] LocalStorage template manager (save / load / delete).
- [x] Turkish / English interface and custom logo upload.
- [x] GPL-3.0 license.
- [x] APA 7, MLA 9, Chicago 17, IEEE, Harvard, Turabian, GB/T 7714 renderers.
- [x] Numbered output (`[n]`) for IEEE and GB/T 7714 via `NUMBERED_STYLES`.
- [x] BibTeX / RIS export with shared `citeKey()`.
- [x] Tolerant `.bib` / `.ris` import (Zotero, Mendeley, JabRef) with LaTeX cleanup.
- [x] Bibliography workbench: style switching, single-record promotion, bulk download.
- [x] University presets (ODTÜ, Hacettepe, Gazi, İTÜ, Boğaziçi, Marmara, İstanbul, Ege).
- [x] CSL / BibLaTeX fields preserved (`date`, `eventdate`, `urldate`, `langid`, `shorttitle`).
- [x] Multi-page print stack: cover + optional abstract + table of contents.
- [x] Rich-text abstract with an allowlist sanitiser and plain-text paste.
- [x] Academic style checker with one-click mechanical fixes.
- [x] Reference scanner: PDF text extraction (lazy `pdfjs-dist`) or pasted list.
- [x] LaTeX export of cover, abstract, TOC and bibliography (inline or `.bib`).
- [x] Cite-key substitution in running text (`[@key]`, `@key`, `[key]`).
- [x] Account-free sync via `.ahelper.json` snapshot and `#w=` share link.
- [x] Reset dialog with focus trap, Escape close and focus restore.
- [x] Permanent `role="status"` live region; keyboard-reachable file pickers.
- [x] Arrow / Home / End navigation in the imported bibliography.
- [x] Vitest unit suites for services, palette guard and html2pdf options.
- [x] Playwright e2e: PDF geometry, citations, export/sync, accessibility, editor/scanner.
- [x] GitHub Actions CI: typecheck → lint → unit coverage; separate e2e job.
- [x] README feature, setup, command and architecture summary.
- [x] `ARCHITECTURE.md` component graph and directory layout.
- [x] `DESIGN.md` token frontmatter + visual/component rules.
- [x] Root `KNOWLEDGE.md`, `TASKS.md`, `AGENTS.md` (this Core Docs pass).

## [2026-11-20] — Minimal premium theme
- [x] Semantic sRGB design tokens (`--ah-*`) + `.dark` mirror + `@theme inline` mapping.
- [x] Sticky app bar: one primary action (PDF), ghost/quiet secondary controls.
- [x] Sectioned card layout; form regrouped by printed hierarchy; template chips.
- [x] Calm status line, backdrop-dismissable reset dialog, dangerous action in `danger`.
- [x] Bundled `public/bilecik-logo.jpg`; removed the dead Wikimedia hotlink.
- [x] Validation routed to the live region instead of `window.alert`.
- [x] Mobile: contained A4 horizontal scroll, wrapped logo row, 44px targets, 16px fields.
- [x] Pre-paint theme application (no flash on reload).
- [x] `DESIGN.md` rewritten for the new tokens and component rules.
- [x] Verified: typecheck, lint, 212 unit tests, 63 e2e tests (A4 baseline unchanged).
