# 🧠 Knowledge Base - Academic Helper

## 📐 Academic Standards & Formatting
- **Typography Hierarchy**:
  - Title / Institution: 16 pt Bold, All Caps or Title Case.
  - Department / Subject: 14 pt Semi-bold.
  - Student / Instructor / Date details: 12 pt Regular.
- **Font**: Times New Roman (fallback: `Liberation Serif`, `Nimbus Roman`, `serif`).
- **Margins**: Standard 2.5 cm (left, right, top, bottom) or 3.0 cm inner gutter.

## ⚙️ Technical Gotchas
- **html2pdf.js scaling**: When exporting to PDF, canvas pixel density should be clamped to `2` to ensure high print resolution without inflating PDF file size beyond 5MB.
- **LocalStorage Key Names**:
  - `academic_helper_templates`: JSON array of saved cover templates.
  - `academic_helper_last_form`: Current active form state.
  - `academic_helper_lang`: User language preference (`tr` or `en`).
