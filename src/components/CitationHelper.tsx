import React from 'react';
import { Icons } from './Icons';
import { CitationImport } from './CitationImport';
import { TranslationKeys } from '../i18n';
import { CitationRecord, CitationStyle } from '../types';
import { CITATION_STYLES, citationToHtml, ExportFormat } from '../services/citationFormats';

interface CitationHelperProps {
    citationInput: string;
    setCitationInput: (value: string) => void;
    formattedCitation: string;
    isCitationLoading: boolean;
    handleFetchCitation: () => void;
    copyToClipboard: () => void;
    handleStyleChange: (style: CitationStyle) => void;
    handleExport: (format: ExportFormat) => void;
    citationStyle: CitationStyle;
    hasRecord: boolean;
    importedRecords: CitationRecord[];
    activeSourceId: string | null;
    renderImportedCitation: (record: CitationRecord, index: number) => string;
    handleImportFile: (e: React.ChangeEvent<HTMLInputElement>) => void;
    handleSelectImported: (record: CitationRecord) => void;
    handleExportAll: (format: ExportFormat) => void;
    t: (key: keyof TranslationKeys) => string;
}

export const CitationHelper: React.FC<CitationHelperProps> = ({
    citationInput,
    setCitationInput,
    formattedCitation,
    isCitationLoading,
    handleFetchCitation,
    copyToClipboard,
    handleStyleChange,
    handleExport,
    citationStyle,
    hasRecord,
    importedRecords,
    activeSourceId,
    renderImportedCitation,
    handleImportFile,
    handleSelectImported,
    handleExportAll,
    t
}) => {
    return (
        <section className="ui-card" aria-labelledby="citations-title">
            <h2 id="citations-title" className="ui-card-title mb-4">
                <Icons.Clipboard size={16} className="text-faint" />
                {t('citation_helper_title')}
            </h2>

            <form
                className="flex flex-col gap-2 sm:flex-row"
                onSubmit={(e) => {
                    e.preventDefault();
                    handleFetchCitation();
                }}
            >
                <input
                    type="text"
                    value={citationInput}
                    onChange={(e) => setCitationInput(e.target.value)}
                    placeholder={t('citation_placeholder')}
                    aria-label={t('citation_placeholder')}
                    className="flex-1"
                />
                <button
                    type="submit"
                    disabled={isCitationLoading}
                    className="btn btn-accent shrink-0"
                >
                    <Icons.Search size={15} />
                    {isCitationLoading ? t('searching') : t('create')}
                </button>
            </form>

            {hasRecord && (
                <div className="mt-3 flex flex-wrap items-center gap-2" data-testid="citation-controls">
                    <label htmlFor="citation-style" className="text-xs font-medium text-muted">
                        {t('citation_style_label')}
                    </label>
                    <select
                        id="citation-style"
                        data-testid="citation-style-select"
                        value={citationStyle}
                        onChange={(e) => handleStyleChange(e.target.value as CitationStyle)}
                        className="h-8 min-h-0 w-auto py-0 pr-7 pl-2 text-xs font-medium"
                    >
                        {CITATION_STYLES.map((s) => (
                            <option key={s.id} value={s.id}>{s.label}</option>
                        ))}
                    </select>
                    <span className="ml-1 text-xs font-medium text-faint">{t('export_label')}</span>
                    <button
                        data-testid="export-bibtex"
                        onClick={() => handleExport('bibtex')}
                        className="btn btn-ghost btn-sm"
                    >
                        {t('export_bibtex')}
                    </button>
                    <button
                        data-testid="export-ris"
                        onClick={() => handleExport('ris')}
                        className="btn btn-ghost btn-sm"
                    >
                        {t('export_ris')}
                    </button>
                </div>
            )}

            {formattedCitation && (
                <div className="mt-3 flex items-start gap-3 rounded-lg border border-hairline bg-surface-soft p-3">
                    <p
                        data-testid="citation-output"
                        className="min-w-0 flex-1 font-serif text-[13px] leading-relaxed text-ink-soft"
                        dangerouslySetInnerHTML={{ __html: citationToHtml(formattedCitation) }}
                    ></p>
                    <button
                        onClick={copyToClipboard}
                        className="btn btn-quiet btn-sm btn-icon shrink-0"
                        aria-label={t('copy_citation')}
                        title={t('copy_citation')}
                    >
                        <Icons.Clipboard size={15} />
                    </button>
                </div>
            )}

            <CitationImport
                records={importedRecords}
                activeSourceId={activeSourceId}
                renderCitation={renderImportedCitation}
                onSelect={handleSelectImported}
                onImport={handleImportFile}
                onExportAll={handleExportAll}
                t={t}
            />
        </section>
    );
};
