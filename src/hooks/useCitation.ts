import { useCallback, useMemo, useState } from 'react';

import { TranslationKeys } from '../i18n';
import { CitationRecord, CitationStyle, Language } from '../types';
import { fetchCitationRecord } from '../services/citationService';
import { parseCitationFile } from '../services/importService';
import {
    bulkExportFileName,
    citationToPlainText,
    ExportFormat,
    exportFileName,
    formatCitation,
    serializeAll,
    serializeExport,
} from '../services/citationFormats';

type T = (key: keyof TranslationKeys, params?: Record<string, string>) => string;

interface UseCitationOptions {
    lang: Language;
    t: T;
    showStatus: (message: string) => void;
}

/** Triggers a client-side file download for generated text exports. */
export const downloadTextFile = (content: string, fileName: string): void => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
};

/**
 * Owns everything the citation panel needs: the current record, the style, the
 * records loaded from a `.bib` / `.ris` file, and the export handlers.
 */
export function useCitation({ lang, t, showStatus }: UseCitationOptions) {
    const [citationInput, setCitationInput] = useState('');
    const [citationRecord, setCitationRecord] = useState<CitationRecord | null>(null);
    const [importedRecords, setImportedRecords] = useState<CitationRecord[]>([]);
    const [citationStyle, setCitationStyle] = useState<CitationStyle>('apa7');
    const [isCitationLoading, setIsCitationLoading] = useState(false);

    const formattedCitation = useMemo(
        () => (citationRecord ? formatCitation(citationRecord, citationStyle, lang) : ''),
        [citationRecord, citationStyle, lang],
    );

    /** Imported entries keep their list position, which IEEE needs for `[n]`. */
    const renderImportedCitation = useCallback(
        (record: CitationRecord, index: number) => formatCitation(record, citationStyle, lang, index),
        [citationStyle, lang],
    );

    const handleFetchCitation = async () => {
        const input = citationInput.trim();
        if (!input) return;

        setIsCitationLoading(true);
        try {
            setCitationRecord(await fetchCitationRecord(input, lang, t));
        } catch (error: unknown) {
            setCitationRecord(null);
            const message = error instanceof Error ? error.message : String(error);
            showStatus(`${lang === 'tr' ? 'Hata' : 'Error'}: ${message}`);
        } finally {
            setIsCitationLoading(false);
        }
    };

    /** Loads a whole .bib / .ris file as the working bibliography. */
    const handleImportCitationFile = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;

        const reader = new FileReader();
        reader.onload = () => {
            const parsed = parseCitationFile(file.name, typeof reader.result === 'string' ? reader.result : '');
            if (parsed.length === 0) {
                showStatus(t('citation_import_failed'));
                return;
            }
            setImportedRecords(parsed);
            setCitationRecord(parsed[0]);
            showStatus(t('citation_import_done', { count: String(parsed.length) }));
        };
        reader.onerror = () => showStatus(t('citation_import_failed'));
        reader.readAsText(file);
    };

    const handleExportCitation = (format: ExportFormat) => {
        if (!citationRecord) return;
        downloadTextFile(serializeExport(citationRecord, format), exportFileName(citationRecord, format));
        showStatus(t('citation_exported', { format: format.toUpperCase() }));
    };

    const handleExportAllCitations = (format: ExportFormat) => {
        if (importedRecords.length === 0) return;
        downloadTextFile(serializeAll(importedRecords, format), bulkExportFileName(format));
        showStatus(t('citation_export_all_done', { count: String(importedRecords.length) }));
    };

    /** Adds scanned records to the library, skipping ones already present. */
    const addScannedRecords = useCallback((incoming: CitationRecord[]) => {
        if (incoming.length === 0) return 0;
        setImportedRecords((prev) => {
            const known = new Set(prev.map((record) => record.sourceId));
            const fresh = incoming.filter((record) => !known.has(record.sourceId));
            return [...prev, ...fresh];
        });
        // Same as the .bib import: the first entry becomes the working copy.
        setCitationRecord(incoming[0]);
        return incoming.length;
    }, []);

    /** Copies the citation output to the clipboard, without its markup. */
    const copyToClipboard = useCallback(() => {
        navigator.clipboard.writeText(citationToPlainText(formattedCitation)).then(
            () => showStatus(t('citation_copied')),
            () => showStatus(t('copy_error')),
        );
    }, [formattedCitation, showStatus, t]);

    const resetCitations = () => {
        setCitationInput('');
        setCitationRecord(null);
        setImportedRecords([]);
    };

    return {
        citationInput,
        setCitationInput,
        citationRecord,
        citationStyle,
        setCitationStyle,
        importedRecords,
        setImportedRecords,
        addScannedRecords,
        isCitationLoading,
        formattedCitation,
        renderImportedCitation,
        handleFetchCitation,
        handleImportCitationFile,
        handleSelectImported: setCitationRecord,
        copyToClipboard,
        handleExportCitation,
        handleExportAllCitations,
        resetCitations,
    };
}
