import { useState } from 'react';
import html2pdf from 'html2pdf.js';

import { TranslationKeys } from '../i18n';
import { FormData, Language } from '../types';
import { getPdfOptions } from '../constants';

type T = (key: keyof TranslationKeys, params?: Record<string, string>) => string;

export interface UsePdfExportOptions {
    /** Container that is rasterised: one `.ah-page` per sheet. */
    stackRef: React.RefObject<HTMLDivElement | null>;
    form: FormData;
    lang: Language;
    t: T;
    showStatus: (message: string) => void;
}

const pdfFileName = (subject: string, lang: Language): string =>
    subject
        .replace(/[^a-z0-9_-\s]/gi, '')
        .replace(/\s+/g, ' ')
        .trim()
        .replace(/\s/g, '_') || (lang === 'tr' ? 'Odev_Kapagi' : 'Assignment_Cover');

const isPlaceholder = (value: string, placeholder: string) => !value || value === placeholder;

/**
 * Drives the html2pdf.js export. The whole print stack is handed over at once,
 * so the page count follows the number of enabled `.ah-page` sections.
 */
export function usePdfExport({ stackRef, form, lang, t, showStatus }: UsePdfExportOptions) {
    const [isDownloading, setIsDownloading] = useState(false);

    const isComplete = () =>
        Boolean(form.subject) &&
        !isPlaceholder(form.studentName, t('default_student_name')) &&
        !isPlaceholder(form.studentNumber, t('default_student_number'));

    const handleDownloadPdf = () => {
        if (!isComplete()) {
            window.alert(t('pdf_validation_error'));
            return;
        }

        const element = stackRef.current;
        if (!element) return;

        setIsDownloading(true);
        showStatus(t('pdf_generating_wait'));

        html2pdf()
            .set(getPdfOptions(pdfFileName(form.subject, lang)))
            .from(element)
            .save()
            .then(() => showStatus(t('pdf_success')))
            .catch((err: unknown) => {
                console.error('PDF Indirme Hatasi:', err);
                showStatus(t('general_error'));
            })
            .finally(() => setIsDownloading(false));
    };

    return { isDownloading, handleDownloadPdf };
}
