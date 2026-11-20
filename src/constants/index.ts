import { Language, FormData } from '../types';
import { translations } from '../i18n';

export const TEMPLATES_KEY = 'academicHelperTemplates';
export const LANG_KEY = 'academicHelperLang';
export const CONTENT_LANG_KEY = 'academicHelperContentLang';
export const THEME_KEY = 'theme';

/**
 * The language of the *document*, independent of the interface language. It
 * drives the cover defaults and the LaTeX `babel` package, so a Turkish student
 * can work in an English interface and vice versa.
 */
export const CONTENT_LANGUAGES: { id: Language; label: string; babel: string }[] = [
    { id: 'tr', label: 'Türkçe', babel: 'turkish' },
    { id: 'en', label: 'English', babel: 'english' },
];

export const babelLanguage = (contentLanguage: Language): string =>
    CONTENT_LANGUAGES.find((entry) => entry.id === contentLanguage)?.babel ?? 'english';

/** Id of the element handed to html2pdf; see `getPdfOptions`. */
export const PRINT_STACK_ID = 'print-stack';

/**
 * Shipped with the app (`public/bilecik-logo.jpg`) instead of hotlinked from
 * Wikimedia: the remote file 404s, and a same-origin asset also keeps
 * html2canvas free of cross-origin waits during PDF export.
 */
export const DEFAULT_LOGO = "bilecik-logo.jpg";

export const getInitialData = (lang: Language = 'en'): FormData => ({
    headerLine1: 'T.C.',
    headerLine2: translations[lang].default_university,
    headerLine3: translations[lang].default_institute,
    subject: translations[lang].default_subject,
    assignmentType: translations[lang].default_assignment_type,
    studentName: translations[lang].default_student_name, 
    studentNumber: translations[lang].default_student_number, 
    advisorLabel: translations[lang].default_advisor_label,
    advisorName: translations[lang].default_advisor_name,
    city: translations[lang].default_city,
    year: new Date().getFullYear().toString()
});

/**
 * Options for the html2pdf.js export.
 *
 * html2pdf slices the rasterised image every 1122px (one `.ah-page`). Anything
 * that adds height between the pages — the preview's flex `gap`, for
 * instance — pushes the content off its slice and produces an extra blank
 * sheet, so the gap is collapsed in html2canvas' clone.
 */
export const getPdfOptions = (fileName: string) => ({
    margin: 0, 
    filename: `${fileName}.pdf`,
    image: { type: 'jpeg' as const, quality: 0.98 },
    html2canvas: { 
        scale: 2, 
        useCORS: true, 
        allowTaint: true,
        logging: false,
        scrollX: 0,
        scrollY: 0,
        onclone: (doc: Document) => {
            const stack = doc.getElementById(PRINT_STACK_ID);
            if (stack instanceof HTMLElement) {
                stack.style.gap = '0px';
                stack.style.rowGap = '0px';
            }
        }
    },
    jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' as const }
});
