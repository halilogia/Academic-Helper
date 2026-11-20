# ✅ TASKS.md — Academic Helper

Single checklist for project work. A task moves to **Done** only when its
verification command has passed and the matching doc line was updated.
Open backlog is also mirrored in [CHANGELOG.md](CHANGELOG.md#-roadmap); when the
two disagree, this file is the working view and CHANGELOG is the release log.

## 🎯 Current goal

Ship a trustworthy, fully client-side academic helper: covers, multi-page
documents, citations in seven styles, LaTeX and account-free transfer — without
regressing the print geometry or accessibility contract.

## 🚧 In progress

- [/] **Core Docs compliance:** keep `README`, `ARCHITECTURE`, `ROADMAP`,
  `CHANGELOG`, `KNOWLEDGE`, `TASKS`, `AGENTS`, `SKILLS`, `DESIGN` present, under
  200 lines, and linked from the README.
- [/] **Version alignment:** `package.json` says `1.0.0` while `ROADMAP.md` labels
  v2.0 as current and CHANGELOG keeps everything under `[Unreleased]`. Pick one
  release version and update all three together.
- [/] **Roadmap drift:** `ROADMAP.md` still lists BibTeX/Zotero upload as pending
  although `.bib`/`.ris` import is implemented and tested. Reconcile the roadmap
  with the real feature set.

## 📋 Backlog (next)

### Citation workbench
- [ ] Search, sort and single-record delete inside an imported library.
- [ ] Bulk export limited to selected records only.
- [ ] Preserve and round-trip remaining CSL fields not yet modelled.
- [ ] Add regression fixtures for malformed `.bib` / `.ris` and unknown entry types.

### Layout & document
- [ ] Margin / alignment variants and logo placement options.
- [ ] Page numbering across cover, abstract and table of contents.
- [ ] Auto-fill table-of-contents page numbers from headings and added sections.
- [ ] Broaden the reference scanner for column layouts and multilingual lists.

### Platform & quality
- [ ] Raise coverage on hooks (`useCitation`, `useTransfer`, `usePdfExport`)
      where logic is currently only exercised through e2e.
- [ ] Re-verify the Windows visual baseline after any intentional layout change
      (`npx playwright test --update-snapshots`) and commit it.
- [ ] Refresh `ARCHITECTURE.md`'s e2e listing: `editor-scanner.spec.ts` and
      `e2e/fixtures/references.pdf` are missing from the directory map.
- [ ] Add a short "troubleshooting" section for the stale `dist` / port 4173 case.

### Future vision (from ROADMAP v3.0)
- [ ] AI-assisted literature summary — must remain opt-in and must not break the
      "no data leaves the browser" default. This is an architectural decision,
      not a silent dependency.
- [ ] Direct Overleaf / LaTeX project export.

## ✅ Done

- **Minimal premium UI theme** (2026-11-20): semantic sRGB tokens + dark mirror
  in `src/index.css`, sticky app bar, sectioned cards, redesigned form, calm
  status line, backdrop-dismissable dialog, mobile fixes (44px targets, 16px
  fields, contained sheet scroll). Verified with `npm run typecheck`, `npm run
  lint`, `npm test` (212) and `npm run test:e2e` (63, A4 baseline included).
- **Bundled university logo** (2026-11-20): `public/bilecik-logo.jpg` replaces
  the dead Wikimedia URL that produced "Image Failed to Load" on every cover.
- **`DESIGN.md` rewritten** for the new tokens, control hierarchy and print
  contract.

Tamamlanan geçmiş görevler (31 adet) [taskslog.md](taskslog.md) dosyasına arşivlenmiştir.

## 🧭 How to pick up work

1. Install dependencies first: `npm install` (the checkout may not contain
   `node_modules`; `npm test` then works).
2. Read [AGENTS.md](AGENTS.md) and [KNOWLEDGE.md](KNOWLEDGE.md) before editing.
3. Make the smallest change; add a regression test for every bug.
4. Run `npm run test:all` before calling the task done.
5. Update this file and `CHANGELOG.md` in the same commit.
