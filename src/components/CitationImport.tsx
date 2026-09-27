import React from 'react';
import { Icons } from './Icons';
import { FileInputButton } from './FileInputButton';
import { TranslationKeys } from '../i18n';
import { CitationRecord } from '../types';
import { citationToHtml, ExportFormat } from '../services/citationFormats';
import { IMPORT_EXTENSIONS } from '../services/importService';

interface CitationImportProps {
    records: CitationRecord[];
    activeSourceId: string | null;
    renderCitation: (record: CitationRecord, index: number) => string;
    onSelect: (record: CitationRecord) => void;
    onImport: (e: React.ChangeEvent<HTMLInputElement>) => void;
    onExportAll: (format: ExportFormat) => void;
    t: (key: keyof TranslationKeys) => string;
}

/**
 * Loads a `.bib` / `.ris` file as a working bibliography: the whole list is
 * rendered in the selected style (IEEE gets its `[n]` numbering here) and a
 * single entry can be promoted to the citation output for copying.
 */
export const CitationImport: React.FC<CitationImportProps> = ({
    records,
    activeSourceId,
    renderCitation,
    onSelect,
    onImport,
    onExportAll,
    t
}) => {
    /** Arrow keys / Home / End walk the list so it can be used without a mouse. */
    const onNavigate = (e: React.KeyboardEvent, index: number, total: number) => {
        const last = total - 1;
        const target =
            e.key === 'ArrowDown' || e.key === 'ArrowRight'
                ? Math.min(index + 1, last)
                : e.key === 'ArrowUp' || e.key === 'ArrowLeft'
                  ? Math.max(index - 1, 0)
                  : e.key === 'Home'
                    ? 0
                    : e.key === 'End'
                      ? last
                      : undefined;
        if (target === undefined || target === index) return;
        e.preventDefault();
        const buttons = (e.currentTarget.closest('ol') as HTMLElement | null)?.querySelectorAll('button');
        buttons?.[target]?.focus();
    };

    return (
        <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700" data-testid="citation-import">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <FileInputButton
                    id="citation-import-input"
                    testId="citation-import-input"
                    label={t('citation_import_label')}
                    Icon={Icons.Upload}
                    accept={IMPORT_EXTENSIONS.join(',')}
                    onChange={onImport}
                />
                <p className="text-[11px] text-gray-500 dark:text-gray-400">{t('citation_import_help')}</p>
            </div>

            {records.length > 0 && (
                <div className="mt-3">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                        <h4 className="text-xs font-bold text-gray-700 dark:text-gray-300">
                            {t('citation_import_list_title')} ({records.length})
                        </h4>
                        <span className="text-xs font-medium text-gray-600 dark:text-gray-300 ml-auto">
                            {t('citation_export_all_label')}
                        </span>
                        <button
                            data-testid="export-all-bibtex"
                            onClick={() => onExportAll('bibtex')}
                            className="px-2.5 py-1.5 text-xs font-medium rounded-md bg-emerald-600 hover:bg-emerald-700 text-white transition-colors active:scale-95"
                        >
                            {t('export_bibtex')}
                        </button>
                        <button
                            data-testid="export-all-ris"
                            onClick={() => onExportAll('ris')}
                            className="px-2.5 py-1.5 text-xs font-medium rounded-md bg-emerald-600 hover:bg-emerald-700 text-white transition-colors active:scale-95"
                        >
                            {t('export_ris')}
                        </button>
                    </div>

                    <ol className="max-h-64 overflow-y-auto space-y-1 pr-1">
                        {records.map((record, index) => {
                            const isActive = record.sourceId === activeSourceId;
                            return (
                                <li key={record.sourceId}>
                                    <button
                                        type="button"
                                        onClick={() => onSelect(record)}
                                        onKeyDown={(e) => onNavigate(e, index, records.length)}
                                        aria-current={isActive}
                                        className={`w-full text-left px-2.5 py-1.5 rounded-md text-xs border transition-colors ${
                                            isActive
                                                ? 'border-blue-400 dark:border-blue-500 bg-blue-50 dark:bg-gray-700'
                                                : 'border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700'
                                        }`}
                                        dangerouslySetInnerHTML={{
                                            __html: citationToHtml(renderCitation(record, index + 1)),
                                        }}
                                    />
                                </li>
                            );
                        })}
                    </ol>
                </div>
            )}
        </div>
    );
};
