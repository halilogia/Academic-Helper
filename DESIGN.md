---
name: Academic Helper
version: 1.0.0
theme:
  mode: light-default-with-dark
  palette:
    canvas: "#f4f3ef"        # warm paper desk
    surface: "#ffffff"       # cards
    surfaceSoft: "#faf9f5"   # inset panels, editor chrome
    hairline: "#e5e2d9"      # 1px borders
    hairlineStrong: "#d3cec2"
    ink: "#1c1f1b"           # primary text + primary button
    muted: "#6b7069"         # labels, secondary copy
    faint: "#98a094"         # section eyebrows, metadata
    accent: "#2f5d50"        # pine — the single accent
    success: "#2e6b4f"
    danger: "#a8442f"
    warning: "#8a6a2f"
  dark:
    canvas: "#0e100f"
    surface: "#171a18"
    surfaceSoft: "#1d211e"
    hairline: "#2b302b"
    hairlineStrong: "#3d433d"
    ink: "#e9eae3"
    accent: "#8bb49d"
typography:
  family:
    sans: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
    serif: "'Times New Roman', Times, Georgia, serif"   # printed pages + citations only
    mono: "ui-monospace, Consolas, monospace"           # BibTeX, pasted references
  scale: [11, 12, 13, 14, 15, 17, 24]
spacing: { unit: 4px, scale: [4, 8, 12, 16, 20, 24, 32, 44] }
radii: { input: 8px, card: 14px, dialog: 16px, pill: 999px }
---

# Design Specification — Academic Helper

## 1. Visual Atmosphere

Academic Helper is a **quiet reading room, not a dashboard**. The sheet is the
hero; the chrome exists to edit it and then get out of the way.

- **Warm paper, graphite ink, one accent.** The canvas is bone (`#f4f3ef`), cards
  are white, text is near-black. Pine (`#2f5d50`) marks focus, selection and the
  single accent action. Nothing else is coloured except semantic states.
- **Two voices.** Sans-serif for the machinery (labels, buttons, chips, help
  text). Serif is reserved for what a supervisor reads: printed cover, abstract,
  and citation text in the workbench.
- **Hairlines over shadows.** Cards use a 1px `#e5e2d9` border plus a very soft
  ambient shadow. No heavy frames, no gradients, no coloured borders.
- **Numbers behave.** Page counters, years and list counts use `tabular-nums`.
- **Motion is confirmation.** 140ms colour transitions only. No bounce, no pulse,
  no autoplaying decoration.
- **Print is a first-class surface.** Every screen degrades honestly to A4: no
  dark fills, no shadows, no interactive chrome leaking into the PDF.

## 2. Theme tokens

All colours live as CSS custom properties in `src/index.css`:

- `:root` holds the light theme, `.dark` overrides the same names.
- `@theme inline` maps them to Tailwind utilities (`bg-surface`, `text-muted`,
  `border-hairline`, `bg-accent-soft`, …), so a component never hard-codes a hex.
- Values are literal sRGB hex, never `oklch()`: html2canvas cannot parse CSS
  Color 4 and would abort the PDF export. `src/__tests__/palette.test.ts`
  enforces this for the Tailwind palette.
- The whole UI follows `prefers`-independent user choice: the theme is stored in
  `localStorage.theme` and applied by an inline script before first paint, so a
  reload never flashes the wrong theme.

## 3. Component rules

### 3.1 Card (`ui-card`)

- White surface, 1px hairline, 14px radius, 20–24px padding.
- One `ui-card-title` per card: 15px, 600, with a faint 16–17px icon.
- Sections inside a card are separated by a 1px hairline and an eyebrow label
  (`ui-section-title`: 11px, uppercase, `letter-spacing: .09em`, faint).
- Never nest a card inside a card; split the page into sibling cards instead.

### 3.2 Controls (`btn`)

- One primary action per view: filled `ink` (`btn-primary`) — the PDF download.
- The accent fill (`btn-accent`) is reserved for the action that produces the
  card's content, e.g. "Create" in the citation panel.
- Everything else is `btn-ghost` (hairline outline) or `btn-quiet` (text/icon
  only). Destructive confirmation uses `btn-danger` and always carries a label.
- Heights: 32px (`btn-sm`) and 40px; 44px minimum on phones.
- Focus: 2px accent outline, 2px offset. Text fields use a 3px accent ring.

### 3.3 Forms

- Every text input, select and textarea inherits one base style from `index.css`
  (40px min height, 8px radius, hairline, accent focus ring). Never re-style a
  field locally; add a token instead.
- Labels are 12px medium `muted`, placed above the field, tied with `htmlFor`.
- Section eyebrows describe the printed hierarchy (16/14/12pt), not the widget.
- Placeholders are examples only and never the only label.

### 3.4 Preview

- The stack is fixed at 210mm; the card scrolls horizontally rather than
  stretching the sheet, so the frame always matches the paper.
- Each sheet gets a hairline `outline` (zero layout height) and an ambient
  shadow. Both disappear in print.
- A4 geometry (`210mm × 1122px`, `3cm 2.5cm` padding) is owned by `.ah-page` and
  must not be edited with a layout change — run the PDF e2e suite instead.

### 3.5 Status and dialogs

- The status line is a permanent live region: hairline card, accent dot, text —
  no pulsing, no toasts that cover the sheet.
- Dialogs use a scrim + backdrop blur, a 16px radius panel, ghost cancel and
  `danger` confirm. Backdrop click, Escape and the focus trap are mandatory.

## 4. Do's & Don'ts

**Do**

1. Use the semantic tokens; never a raw Tailwind shade in new UI code.
2. Keep one primary action per view and one accent hue per screen.
3. Prefer whitespace and hairlines to borders and shadows.
4. Keep every label literal and translated in both `tr.ts` and `en.ts`.
5. Show state with text as well as colour ("3 filters", "Copied").
6. Verify at 1440px, 1280px, 390px and on the A4 print snapshot.
7. Keep focus visible on every interactive element, including file pickers.
8. Let the sheet carry the identity: serif, print-exact, no chrome in the PDF.

**Don't**

1. Don't fill cards or selected rows with saturated accent colour.
2. Don't introduce a second accent hue or an "AI" gradient.
3. Don't use icon-only buttons for destructive actions.
4. Don't truncate years, page ranges or DOIs.
5. Don't animate layout properties or exceed 200ms.
6. Don't use `oklch()`/modern colour functions on any surface in the print stack.
7. Don't let hover states, buttons or tooltips appear in print output.
8. Don't add a typeface family beyond the sans / serif / mono trio.
