import React from 'react';
import { Icons } from './Icons';
import { TranslationKeys } from '../i18n';
import { BibliographyMode } from '../hooks/useTransfer';
import { WORKSPACE_FILE_SUFFIX } from '../services/syncService';

interface ExportPanelProps {
    onCopyLatex: () => void;
    onDownloadLatex: () => void;
    bibliographyMode: BibliographyMode;
    onBibliographyModeChange: (mode: BibliographyMode) => void;
    citeKeys: string[];
    onDownloadReferencesBib: () => void;
    onDownloadWorkspace: () => void;
    onImportWorkspace: (e: React.ChangeEvent<HTMLInputElement>) => void;
    onCopyShareLink: () => void;
    onApplyShareLink: () => void;
    canApplyShareLink: boolean;
    t: (key: keyof TranslationKeys) => string;
}

const actionClass =
    'px-3 py-2 text-xs font-medium rounded-md bg-indigo-600 hover:bg-indigo-700 text-white transition-colors active:scale-95 flex items-center gap-1.5 disabled:bg-gray-400';

/**
 * Everything that leaves the browser: the LaTeX source of the current document
 * and the workspace snapshot used to carry the setup to another device.
 */
export const ExportPanel: React.FC<ExportPanelProps> = ({
    onCopyLatex,
    onDownloadLatex,
    bibliographyMode,
    onBibliographyModeChange,
    citeKeys,
    onDownloadReferencesBib,
    onDownloadWorkspace,
    onImportWorkspace,
    onCopyShareLink,
    onApplyShareLink,
    canApplyShareLink,
    t
}) => {
    return (
        <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700" data-testid="export-panel">
            <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-bold text-gray-700 dark:text-gray-200 mr-1">{t('latex_title')}</h3>
                <button type="button" onClick={onCopyLatex} data-testid="copy-latex" className={actionClass}>
                    <Icons.Clipboard size={14} />
                    {t('latex_copy')}
                </button>
                <button type="button" onClick={onDownloadLatex} data-testid="download-latex" className={actionClass}>
                    <Icons.Download size={14} />
                    {t('latex_download')}
                </button>
                {bibliographyMode === 'file' && (
                    <button
                        type="button"
                        onClick={onDownloadReferencesBib}
                        data-testid="download-references-bib"
                        className="px-3 py-2 text-xs font-medium rounded-md bg-emerald-600 hover:bg-emerald-700 text-white transition-colors active:scale-95 flex items-center gap-1.5"
                    >
                        <Icons.Download size={14} />
                        {t('latex_download_bib')}
                    </button>
                )}
            </div>

            {citeKeys.length > 0 && (
                <div className="mt-2 flex flex-wrap items-center gap-2" data-testid="cite-keys">
                    <label htmlFor="bibliography-mode" className="text-[11px] font-semibold text-gray-600 dark:text-gray-400">
                        {t('latex_bibliography')}
                    </label>
                    <select
                        id="bibliography-mode"
                        data-testid="bibliography-mode"
                        value={bibliographyMode}
                        onChange={(e) => onBibliographyModeChange(e.target.value as BibliographyMode)}
                        className="px-2 py-1 text-xs bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                        <option value="inline">{t('latex_bibliography_inline')}</option>
                        <option value="file">{t('latex_bibliography_file')}</option>
                    </select>
                    <span className="text-[11px] text-gray-500 dark:text-gray-400">
                        {t('latex_cite_keys')}: <code className="break-all">{citeKeys.join(', ')}</code>
                    </span>
                </div>
            )}

            <div className="flex flex-wrap items-center gap-2 mt-3">
                <h3 className="text-sm font-bold text-gray-700 dark:text-gray-200 mr-1">{t('sync_title')}</h3>
                <button
                    type="button"
                    onClick={onDownloadWorkspace}
                    data-testid="export-workspace"
                    className={actionClass}
                >
                    <Icons.Download size={14} />
                    {t('sync_export')}
                </button>
                <label
                    className="px-3 py-2 text-xs font-medium rounded-md bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors flex items-center gap-1.5"
                >
                    <Icons.Upload size={14} />
                    {t('sync_import')}
                    <input
                        type="file"
                        className="hidden"
                        data-testid="workspace-import-input"
                        accept={`${WORKSPACE_FILE_SUFFIX},application/json,.json`}
                        onChange={onImportWorkspace}
                    />
                </label>
                <button type="button" onClick={onCopyShareLink} data-testid="copy-share-link" className={actionClass}>
                    <Icons.Plus size={14} />
                    {t('sync_share_link')}
                </button>
                {canApplyShareLink && (
                    <button
                        type="button"
                        onClick={onApplyShareLink}
                        data-testid="apply-share-link"
                        className="px-3 py-2 text-xs font-medium rounded-md bg-emerald-600 hover:bg-emerald-700 text-white transition-colors active:scale-95"
                    >
                        {t('sync_apply_link')}
                    </button>
                )}
            </div>
            <p className="mt-2 text-[11px] text-gray-500 dark:text-gray-400">{t('sync_help')}</p>
        </div>
    );
};
