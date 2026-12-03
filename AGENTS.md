# 🤖 AGENTS.md — Agent Governance for Academic Helper

Rules for every agent or developer touching this repository. Read this file and
[KNOWLEDGE.md](KNOWLEDGE.md) before the first edit. The global
`~/.config/opencode/AGENTS.md` still applies; this file adds project constraints.

## 1. Mission & boundaries

**Mission:** a fully client-side tool that produces standards-compliant academic
covers, multi-page documents and bibliographies (APA 7, MLA 9, Chicago 17, IEEE,
Harvard, Turabian, GB/T 7714) with faithful PDF and LaTeX export.

**Hard boundaries**

- No backend, no accounts, no telemetry. Student data must not leave the browser.
  Only DOI → CrossRef and ISBN → OpenLibrary lookups may go outbound.
- Never change the A4 geometry (`.ah-page`, `#print-stack`, `getPdfOptions`)
  without updating and re-running the PDF e2e suite.
- Never introduce a colour utility without its sRGB hex mirror in `src/index.css`.
- Never bypass `sanitizeRichText` for abstract HTML.
- No new dependency when the platform, an existing package or ~20 lines of code
  solves it. Adding one requires a stated reason in the PR/commit message.
- Destructive git commands are forbidden: `reset --hard`, `push --force`,
  `clean -fd`, `checkout .`. Work additively.

## 2. Roles

| Role | Owns | Must not |
| --- | --- | --- |
| **Implementer** | Smallest working diff, tests, i18n strings, doc updates | Rewrite unrelated files; raise lint limits |
| **Reviewer** | Correctness, invariants in KNOWLEDGE §2, security, naming | Approve without reading the diff |
| **Verifier** | Runs the verification ladder, reports exact output | Call a task done on a partial run |
| **Docs owner** | Keeps the nine Core Docs true and under 200 lines | Invent metrics, phases or features |

One writer per file at a time. If a task spans independent areas, split it by
file ownership rather than editing in parallel on the same file.

## 3. Coding guidelines

- **Stack:** React 19, TypeScript (strict), Vite, Tailwind CSS v4, html2pdf.js,
  `pdfjs-dist` (lazy only), Lucide React.
- **Type safety:** no `any`; prefer explicit interfaces in `src/types/`. Keep
  `tsc --noEmit` clean.
- **State:** `App.tsx` composes and owns shared state; feature state belongs in
  hooks, pure logic in `services/`. Do not put formatting rules in components.
- **Components:** PascalCase, one purpose each, semantic HTML first
  (`button`, `label`, `dialog`), ARIA only where semantics fall short.
- **i18n:** every user-visible string goes to both `src/i18n/tr.ts` and
  `src/i18n/en.ts`, typed by `TranslationKeys`. No literal UI copy.
- **Persistence:** only `academicHelperTemplates`, `academicHelperLang`,
  `academicHelperContentLang`, `theme`. Cover form values stay unpersisted.
- **Comments:** explain *why* (especially geometry, escaping and sanitisation);
  do not narrate the code.
- **Errors:** never swallow them (`catch {}`). Either recover with a user-visible
  status message or rethrow with context.

## 4. Verification ladder

```bash
npm install            # if node_modules is absent
npm run typecheck      # tsc --noEmit
npm run lint           # ESLint, incl. max-lines
npm test               # Vitest (jsdom)
npm run test:e2e       # Playwright; first run: npx playwright install chromium
npm run test:all       # CI-equivalent gate before push
```

Targeted runs:

```bash
npx vitest run src/services/__tests__/citationFormats.test.ts
npx playwright test e2e/pdf-layout.spec.ts
npx playwright test --update-snapshots   # intentional design change only
```

Rules for verification:

- Report the actual command and result. Never claim a pass from a partial run.
- If `npm test` fails with `'vitest' is not recognized`, dependencies are not
  installed — run `npm install` instead of changing code.
- The visual baseline is Windows-only. Do not "fix" a Linux screenshot diff;
  `playwright.config.ts` already skips that single comparison off Windows.
- Kill a stale `vite preview` on port 4173 before e2e, or Playwright reuses the
  old `dist`.

## 5. Definition of Done

1. `npm run test:all` passes (or the affected subset, with the reason stated).
2. Behaviour change has a regression test; bug fix has a failing-before test.
3. Accessibility contract preserved: focus trap, live region, keyboard file
   pickers, arrow-key list navigation.
4. Both languages updated; no hard-coded UI text.
5. `TASKS.md` updated and `CHANGELOG.md` `[Unreleased]` entry added.
6. No new lint suppressions, no raised limits, no dead code.
7. Commit message states what changed and why; push is additive.

## 6. PR / change checklist

- [ ] Read the current file before editing; the target text exists verbatim.
- [ ] Diff limited to the task; no drive-by reformatting.
- [ ] Types, i18n and docs updated together.
- [ ] Print geometry untouched, or baseline intentionally regenerated.
- [ ] Palette hex mirror added for any new colour utility.
- [ ] Abstract HTML still passes through the sanitiser.
- [ ] Citation keys still come from the single `citeKey()` source.
- [ ] Verification output included in the report.

## 7. Documentation map

| File | Purpose |
| --- | --- |
| [README.md](README.md) | What it is, features, setup, commands |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Component graph, directory layout, principles |
| [DESIGN.md](DESIGN.md) | Design tokens + visual/component rules |
| [KNOWLEDGE.md](KNOWLEDGE.md) | Invariants, gotchas, conventions |
| [TASKS.md](TASKS.md) | Working backlog and done log |
| [AGENTS.md](AGENTS.md) | This governance file |
| [ROADMAP.md](ROADMAP.md) | Short-term direction |
| [CHANGELOG.md](CHANGELOG.md) | Release history |

## 8. Escalate instead of guessing

Stop and ask when a change would: alter the no-server principle, change the A4
contract, drop a supported citation style, add a remote service, or require a
data migration in LocalStorage/shared links. These are architectural decisions,
not implementation details.

## ✅ Definition of Done

1. `npm run test` or `npm run build` must pass without errors.
2. `TASKS.md` must be updated.
3. The pre-push gate must be verified; then, commit the changes and push to GitHub.
4. **Type Safety:** Strict TypeScript standards must be maintained; the use of `any` is prohibited.

## Hafıza
- Oturum başında .agents/memory/MEMORY.md indeksini oku.
