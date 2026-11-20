import React from 'react';
import { Icons } from './Icons';
import { FileInputButton } from './FileInputButton';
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

const actionClass = 'btn btn-ghost btn-sm';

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
        <section className="ui-card" data-testid="export-panel" aria-labelledby="export-title">
            <h2 id="export-title" className="ui-card-title mb-4">
                <Icons.Download size={16} className="text-faint" />
                {t('section_export')}
            </h2>

            <div className="space-y-4">
                <div>
                    <h3 className="ui-section-title mb-2.5">{t('latex_title')}</h3>
                    <div className="flex flex-wrap items-center gap-2">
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
                                className={actionClass}
                            >
                                <Icons.Download size={14} />
                                {t('latex_download_bib')}
                            </button>
                        )}
                    </div>

                    {citeKeys.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap items-center gap-2" data-testid="cite-keys">
                            <label htmlFor="bibliography-mode" className="text-[11px] font-medium text-muted">
                                {t('latex_bibliography')}
                            </label>
                            <select
                                id="bibliography-mode"
                                data-testid="bibliography-mode"
                                value={bibliographyMode}
                                onChange={(e) => onBibliographyModeChange(e.target.value as BibliographyMode)}
                                className="h-8 min-h-0 w-auto py-0 pr-7 pl-2 text-xs font-medium"
                            >
                                <option value="inline">{t('latex_bibliography_inline')}</option>
                                <option value="file">{t('latex_bibliography_file')}</option>
                            </select>
                            <span className="text-[11px] text-faint">
                                {t('latex_cite_keys')}: <code className="break-all font-mono text-muted">{citeKeys.join(', ')}</code>
                            </span>
                        </div>
                    )}
                </div>

                <div className="border-t border-hairline pt-4">
                    <h3 className="ui-section-title mb-2.5">{t('sync_title')}</h3>
                    <div className="flex flex-wrap items-center gap-2">
                        <button type="button" onClick={onDownloadWorkspace} data-testid="export-workspace" className={actionClass}>
                            <Icons.Download size={14} />
                            {t('sync_export')}
                        </button>
                        <FileInputButton
                            id="workspace-import-input"
                            testId="workspace-import-input"
                            label={t('sync_import')}
                            Icon={Icons.Upload}
                            accept={`${WORKSPACE_FILE_SUFFIX},application/json,.json`}
                            onChange={onImportWorkspace}
                        />
                        <button type="button" onClick={onCopyShareLink} data-testid="copy-share-link" className={actionClass}>
                            <Icons.Plus size={14} />
                            {t('sync_share_link')}
                        </button>
                        {canApplyShareLink && (
                            <button
                                type="button"
                                onClick={onApplyShareLink}
                                data-testid="apply-share-link"
                                className="btn btn-accent btn-sm"
                            >
                                {t('sync_apply_link')}
                            </button>
                        )}
                    </div>
                    <p className="ui-help mt-2.5">{t('sync_help')}</p>
                </div>
            </div>
        </section>
    );
};
