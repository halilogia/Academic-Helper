# 🏛️ Architecture & System Design - Academic Helper

## 📌 1. Project Overview
Academic Helper is a client-side React 19 web application for generating standard-compliant academic cover pages and APA 7 bibliographies.

## 🛠️ 2. Technology Stack
- **Framework**: React 19 with TypeScript
- **Bundler**: Vite
- **Styling**: Tailwind CSS v4
- **PDF Export**: html2pdf.js
- **Icons**: Lucide React
- **Storage**: Browser LocalStorage

## 📐 3. Component & Flow Architecture

```mermaid
flowchart TD
    App["App.tsx (Root Canvas)"] --> Header["Header.tsx (Navigation & Language)"]
    App --> Form["CoverForm.tsx (Input Controls)"]
    App --> Preview["CoverPreview.tsx (A4 Render Canvas)"]
    App --> Biblio["BibliographyGenerator.tsx (APA 7 Engine)"]
    App --> Template["TemplateManager.tsx (LocalStorage Storage)"]
    
    Preview --> PdfExport["html2pdf.js (Vector/Canvas Export)"]
    Biblio --> CrossRef["CrossRef / OpenLibrary API (DOI/ISBN Lookup)"]
```

## 📂 4. Project Directory Structure
```text
src/
├── App.tsx                     # Main layout and view state orchestrator
├── main.tsx                    # React root mounting
├── index.css                   # Tailwind CSS v4 & custom print rules
├── components/
│   ├── CoverForm.tsx           # Form inputs for academic metadata
│   ├── CoverPreview.tsx        # Live A4 page layout preview
│   ├── BibliographyGenerator.tsx # APA 7 generator & ISBN/DOI fetcher
│   ├── TemplateManager.tsx     # LocalStorage template preset manager
│   ├── Header.tsx              # Top bar with i18n & actions
│   └── ui/                     # Reusable UI widgets (buttons, modals, inputs)
├── hooks/
│   ├── useCoverState.ts        # Cover state & localStorage synchronization
│   └── useI18n.ts              # Translation hook
├── services/
│   ├── pdfService.ts           # html2pdf generation & layout scaling
│   └── doiService.ts           # Academic metadata fetching (DOI / ISBN)
└── types/
    └── cover.ts                # Data types for academic assignments & templates
```

## 🔒 5. Key Architecture Principles
1. **Zero Server Dependency**: 100% client-side operation; student data never leaves the browser.
2. **Deterministic A4 Dimensions**: CSS uses exact millimeter/point definitions (`210mm x 297mm`) matching academic standards.
3. **Graceful Font Fallback**: Local Times New Roman prioritized with remote font fallback guarantees.
