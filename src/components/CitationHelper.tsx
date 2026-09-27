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
        <div className="mb-6 bg-gray-50 dark:bg-gray-700/50 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
            <h3 className="font-bold text-gray-700 dark:text-gray-200 mb-3">{t('citation_helper_title')}</h3>
            <div className="flex flex-col sm:flex-row gap-2">
                <input 
                    type="text"
                    value={citationInput}
                    onChange={(e) => setCitationInput(e.target.value)}
                    placeholder={t('citation_placeholder')}
                    className="flex-grow px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button 
                    onClick={handleFetchCitation} 
                    disabled={isCitationLoading} 
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg flex items-center justify-center gap-2 transition-colors shadow-md active:scale-95 disabled:bg-gray-400"
                >
                    <Icons.Search size={18} />
                    <span className="font-medium">{isCitationLoading ? t('searching') : t('create')}</span>
                </button>
            </div>
            {hasRecord && (
                <div className="mt-3 flex flex-wrap items-center gap-2" data-testid="citation-controls">
                    <label htmlFor="citation-style" className="text-xs font-medium text-gray-600 dark:text-gray-300">
                        {t('citation_style_label')}
                    </label>
                    <select
                        id="citation-style"
                        data-testid="citation-style-select"
                        value={citationStyle}
                        onChange={(e) => handleStyleChange(e.target.value as CitationStyle)}
                        className="px-2 py-1.5 text-xs bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                        {CITATION_STYLES.map((s) => (
                            <option key={s.id} value={s.id}>{s.label}</option>
                        ))}
                    </select>
                    <span className="text-xs font-medium text-gray-600 dark:text-gray-300 ml-2">
                        {t('export_label')}
                    </span>
                    <button
                        data-testid="export-bibtex"
                        onClick={() => handleExport('bibtex')}
                        className="px-2.5 py-1.5 text-xs font-medium rounded-md bg-emerald-600 hover:bg-emerald-700 text-white transition-colors active:scale-95"
                    >
                        {t('export_bibtex')}
                    </button>
                    <button
                        data-testid="export-ris"
                        onClick={() => handleExport('ris')}
                        className="px-2.5 py-1.5 text-xs font-medium rounded-md bg-emerald-600 hover:bg-emerald-700 text-white transition-colors active:scale-95"
                    >
                        {t('export_ris')}
                    </button>
                </div>
            )}
            {formattedCitation && (
                <div className="mt-3 p-3 bg-white dark:bg-gray-800 rounded-md border border-gray-200 dark:border-gray-600 relative group">
                    <p
                        data-testid="citation-output"
                        className="text-sm text-gray-800 dark:text-gray-200 pr-8"
                        dangerouslySetInnerHTML={{ __html: citationToHtml(formattedCitation) }}
                    ></p>
                    <button 
                        onClick={copyToClipboard} 
                        className="absolute top-2 right-2 p-1.5 rounded-md bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 opacity-0 group-hover:opacity-100 transition-opacity" 
                        title={t('copy_citation')}
                    >
                        <Icons.Clipboard size={16} />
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
        </div>
    );
};