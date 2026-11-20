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
        <div className="mt-4 border-t border-hairline pt-4" data-testid="citation-import">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <FileInputButton
                    id="citation-import-input"
                    testId="citation-import-input"
                    label={t('citation_import_label')}
                    Icon={Icons.Upload}
                    accept={IMPORT_EXTENSIONS.join(',')}
                    onChange={onImport}
                />
                <p className="ui-help">{t('citation_import_help')}</p>
            </div>

            {records.length > 0 && (
                <div className="mt-4">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                        <h3 className="text-xs font-semibold text-ink">
                            {t('citation_import_list_title')}
                            <span className="ml-1.5 font-normal tabular-nums text-faint">({records.length})</span>
                        </h3>
                        <span className="ml-auto text-[11px] font-medium text-faint">
                            {t('citation_export_all_label')}
                        </span>
                        <button
                            data-testid="export-all-bibtex"
                            onClick={() => onExportAll('bibtex')}
                            className="btn btn-ghost btn-sm"
                        >
                            {t('export_bibtex')}
                        </button>
                        <button
                            data-testid="export-all-ris"
                            onClick={() => onExportAll('ris')}
                            className="btn btn-ghost btn-sm"
                        >
                            {t('export_ris')}
                        </button>
                    </div>

                    <ol className="max-h-72 space-y-1 overflow-y-auto pr-1">
                        {records.map((record, index) => {
                            const isActive = record.sourceId === activeSourceId;
                            return (
                                <li key={record.sourceId}>
                                    <button
                                        type="button"
                                        onClick={() => onSelect(record)}
                                        onKeyDown={(e) => onNavigate(e, index, records.length)}
                                        aria-current={isActive}
                                        className={`w-full rounded-md border-l-2 px-3 py-2 text-left font-serif text-[12.5px] leading-relaxed transition-colors ${
                                            isActive
                                                ? 'border-l-accent bg-accent-soft text-ink'
                                                : 'border-l-transparent text-ink-soft hover:bg-surface-soft'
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
