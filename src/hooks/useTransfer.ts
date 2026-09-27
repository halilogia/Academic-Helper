import { useCallback, useState } from 'react';

import { TranslationKeys } from '../i18n';
import { AbstractPage, CitationRecord, CitationStyle, FormData, Language, Template, TocPage, Workspace, WorkspaceSnapshot } from '../types';
import { LATEX_FILE_NAME, libraryCiteKeys, REFERENCES_BIB_FILE, referencesLatex, workspaceToLatex } from '../services/latexExport';
import {
    decodeShareLink,
    deserializeWorkspace,
    encodeShareLink,
    serializeWorkspace,
    workspaceFileName,
} from '../services/syncService';
import { downloadTextFile } from './useCitation';

/** Where the LaTeX export puts the bibliography. */
export type BibliographyMode = 'inline' | 'file';

type T = (key: keyof TranslationKeys, params?: Record<string, string>) => string;

export interface UseTransferOptions {
    form: FormData;
    templates: Template[];
    lang: Language;
    contentLanguage: Language;
    theme: string;
    abstractPage: AbstractPage;
    tocPage: TocPage;
    records: CitationRecord[];
    style: CitationStyle;
    t: T;
    showStatus: (message: string) => void;
    /** Hands a decoded snapshot back to the app so it can update its state. */
    applyWorkspace: (snapshot: WorkspaceSnapshot) => void;
}

/**
 * Everything that moves data out of the browser: the LaTeX source of the
 * document and the workspace snapshot used to carry the setup to another
 * device. No account and no server are involved — see `syncService.ts`.
 */
export function useTransfer({
    form,
    templates,
    lang,
    contentLanguage,
    theme,
    abstractPage,
    tocPage,
    records,
    style,
    t,
    showStatus,
    applyWorkspace,
}: UseTransferOptions) {
    const [pendingSnapshot, setPendingSnapshot] = useState<WorkspaceSnapshot | null>(null);
    const [bibliographyMode, setBibliographyMode] = useState<BibliographyMode>('inline');

    const snapshot = (): Workspace => ({
        version: 1,
        lang,
        contentLanguage,
        theme,
        form,
        abstractPage,
        tocPage,
        templates,
        citations: records,
    });

    const latex = useCallback(
        () =>
            workspaceToLatex({
                form,
                abstractPage,
                tocPage,
                records,
                style,
                title: form.subject,
                bibliography: bibliographyMode,
                contentLanguage,
            }),
        [form, abstractPage, tocPage, records, style, bibliographyMode, contentLanguage],
    );

    const copyLatex = () => {
        navigator.clipboard.writeText(latex()).then(
            () => showStatus(t('latex_copied')),
            () => showStatus(t('copy_error')),
        );
    };

    const downloadLatex = () => {
        downloadTextFile(latex(), LATEX_FILE_NAME);
        showStatus(t('latex_copied'));
    };

    /** The library as a BibTeX file, using the same keys as the `.tex`. */
    const downloadReferencesBib = () => {
        const bib = referencesLatex(records);
        if (!bib) return;
        downloadTextFile(bib, REFERENCES_BIB_FILE);
        showStatus(t('latex_bib_downloaded'));
    };

    const downloadWorkspace = () => {
        downloadTextFile(serializeWorkspace(snapshot()), workspaceFileName(form));
        showStatus(t('sync_exported'));
    };

    const importWorkspace = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;

        const reader = new FileReader();
        reader.onload = () => {
            const parsed = deserializeWorkspace(typeof reader.result === 'string' ? reader.result : '');
            if (!parsed) {
                showStatus(t('sync_link_invalid'));
                return;
            }
            applyWorkspace(parsed);
            showStatus(t('sync_imported'));
        };
        reader.onerror = () => showStatus(t('sync_link_invalid'));
        reader.readAsText(file);
    };

    const copyShareLink = () => {
        const { url, droppedImages } = encodeShareLink(snapshot());
        const link = `${window.location.origin}${window.location.pathname}${url}`;
        navigator.clipboard.writeText(link).then(
            () => showStatus(droppedImages > 0 ? t('sync_images_dropped', { count: String(droppedImages) }) : t('sync_link_copied')),
            () => showStatus(t('copy_error')),
        );
    };

    /** Reads a snapshot from the current URL fragment, if there is one. */
    const readShareLink = useCallback(() => {
        const hash = window.location.hash;
        const decoded = decodeShareLink(hash);
        setPendingSnapshot(decoded);
        if (!decoded && hash) showStatus(t('sync_link_invalid'));
        return decoded;
    }, [t, showStatus]);

    const applyShareLink = useCallback(() => {
        if (!pendingSnapshot) return;
        applyWorkspace(pendingSnapshot);
        setPendingSnapshot(null);
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
        showStatus(t('sync_imported'));
    }, [pendingSnapshot, applyWorkspace, showStatus, t]);

    return {
        canApplyShareLink: pendingSnapshot !== null,
        readShareLink,
        applyShareLink,
        copyLatex,
        downloadLatex,
        bibliographyMode,
        setBibliographyMode,
        citeKeys: libraryCiteKeys(records),
        downloadReferencesBib,
        downloadWorkspace,
        importWorkspace,
        copyShareLink,
    };
}
