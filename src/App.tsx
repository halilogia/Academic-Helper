import React, { useState, useRef, useEffect, useCallback } from 'react';

import { translations, TranslationKeys } from './i18n';
import './index.css';

// Types & Constants
import { Language, Template, WorkspaceSnapshot } from './types';
import { citationToPlainText } from './services/citationFormats';
import {
    TEMPLATES_KEY,
    LANG_KEY,
    THEME_KEY,
    DEFAULT_LOGO,
    getInitialData,
} from './constants';
import { findUniversityPreset } from './constants/universityPresets';

// Hooks & Services
import { useFormState } from './hooks/useFormState';
import { useCitation } from './hooks/useCitation';
import { useDocumentPages } from './hooks/useDocumentPages';
import { usePdfExport } from './hooks/usePdfExport';
import { useTransfer } from './hooks/useTransfer';

// Components
import { Header } from './components/Header';
import { StatusMessage } from './components/StatusMessage';
import { TemplateManager } from './components/TemplateManager';
import { CitationHelper } from './components/CitationHelper';
import { DocumentEditor } from './components/DocumentEditor';
import { DocumentPreview } from './components/DocumentPreview';
import { ResetModal } from './components/ResetModal';
import { ExtraPages } from './components/ExtraPages';
import { ExportPanel } from './components/ExportPanel';

export default function App() {
    // --- State Management ---
    const [lang, setLang] = useState<Language>(() => (localStorage.getItem(LANG_KEY) as Language) || 'en');
    const [logoUrl, setLogoUrl] = useState(DEFAULT_LOGO);
    const [imgError, setImgError] = useState(false);
    const [statusMsg, setStatusMsg] = useState("");
    const [theme, setTheme] = useState(() => localStorage.getItem(THEME_KEY) || 'light');
    const [templates, setTemplates] = useState<Template[]>(() => {
        const saved = localStorage.getItem(TEMPLATES_KEY);
        return saved ? JSON.parse(saved) : [];
    });
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);

    const fileInputRef = useRef<HTMLInputElement>(null);
    const printAreaRef = useRef<HTMLDivElement>(null);
    const printStackRef = useRef<HTMLDivElement>(null);

    // Form State Hook
    const { formData, updateField, resetForm, loadFormState } = useFormState(getInitialData(lang));

    // --- Localization ---
    const t = useCallback((key: keyof TranslationKeys, params: Record<string, string> = {}) => {
        let text = translations[lang][key] || (key as string);
        Object.keys(params).forEach(param => {
            text = text.replace(`{${param}}`, params[param]);
        });
        return text;
    }, [lang]);

    useEffect(() => {
        document.title = t('title');
        document.documentElement.lang = lang;
    }, [t, lang]);

    // --- Theme & Persistence ---
    useEffect(() => {
        if (theme === 'dark') {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
        localStorage.setItem(THEME_KEY, theme);
    }, [theme]);

    useEffect(() => {
        localStorage.setItem(TEMPLATES_KEY, JSON.stringify(templates));
    }, [templates]);

    // --- Actions ---
    const showStatus = useCallback((msg: string) => {
        setStatusMsg(msg);
        setTimeout(() => setStatusMsg(""), 4000);
    }, []);

    const toggleTheme = () => setTheme(prev => prev === 'light' ? 'dark' : 'light');

    const toggleLang = () => {
        const newLang = lang === 'tr' ? 'en' : 'tr';
        setLang(newLang);
        localStorage.setItem(LANG_KEY, newLang);
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        updateField(e.target.name, e.target.value);
    };

    const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            window.alert(t('invalid_image_error'));
            if (fileInputRef.current) fileInputRef.current.value = "";
            return;
        }

        const reader = new FileReader();
        reader.onloadend = () => {
            if (typeof reader.result === 'string') {
                setLogoUrl(reader.result);
                // Clear the error only once the new logo is in place: a failure
                // from the previous URL can still land while the file is being
                // read and would otherwise win the race.
                setImgError(false);
            }
        };
        reader.readAsDataURL(file);
    };

    const handleResetLogo = () => {
        setLogoUrl(DEFAULT_LOGO);
        setImgError(false);
    };

    // Document Pages Hook (abstract + table of contents)
    const {
        abstractPage,
        tocPage,
        onToggleAbstract,
        onChangeAbstract,
        onToggleToc,
        onChangeToc,
        onAddTocItem,
        onChangeTocItem,
        onRemoveTocItem,
        applyPages,
        resetPages,
    } = useDocumentPages({
        defaultAbstractTitle: t('default_abstract_title'),
        defaultTocTitle: t('default_toc_title'),
    });

    // Citation Hook (current record, style, imported library, exports)
    const {
        citationInput,
        setCitationInput,
        citationRecord,
        citationStyle,
        setCitationStyle,
        importedRecords,
        isCitationLoading,
        formattedCitation,
        renderImportedCitation,
        handleFetchCitation,
        handleImportCitationFile,
        handleSelectImported,
        handleExportCitation,
        handleExportAllCitations,
        setImportedRecords,
        resetCitations,
    } = useCitation({ lang, t, showStatus });

    // PDF Hook
    const { isDownloading, handleDownloadPdf } = usePdfExport({ stackRef: printStackRef, form: formData, lang, t, showStatus });

    // Transfer Hook (LaTeX + workspace sync)
    const applyWorkspace = useCallback((snapshot: WorkspaceSnapshot) => {
        if (snapshot.form) loadFormState({ ...getInitialData(lang), ...snapshot.form });
        if (snapshot.templates) setTemplates(snapshot.templates);
        if (snapshot.citations) setImportedRecords(snapshot.citations);
        applyPages({ abstractPage: snapshot.abstractPage, tocPage: snapshot.tocPage });
        if (snapshot.lang && snapshot.lang !== lang) {
            setLang(snapshot.lang);
            localStorage.setItem(LANG_KEY, snapshot.lang);
        }
        if (snapshot.theme) setTheme(snapshot.theme);
    }, [lang, loadFormState, applyPages, setImportedRecords]);

    const transfer = useTransfer({
        form: formData,
        templates,
        lang,
        theme,
        abstractPage,
        tocPage,
        records: importedRecords,
        style: citationStyle,
        t,
        showStatus,
        applyWorkspace,
    });

    // Pick up a snapshot that arrived through a share link.
    useEffect(() => {
        if (window.location.hash) transfer.readShareLink();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const triggerReset = () => {
        resetForm(getInitialData(lang));
        setLogoUrl(DEFAULT_LOGO);
        if (fileInputRef.current) fileInputRef.current.value = "";
        setImgError(false);
        resetCitations();
        resetPages();
        setIsConfirmModalOpen(false);
    };

    const handleApplyUniversityPreset = (id: string) => {
        const preset = findUniversityPreset(id);
        if (!preset) return;
        loadFormState({ ...formData, headerLine2: preset.headerLine2, city: preset.city });
        showStatus(t('university_preset_applied'));
    };

    const handleSaveTemplate = () => {
        const name = prompt(t('enter_template_name'));
        if (name && name.trim()) {
            const newTemplate = { id: Date.now(), name: name.trim(), data: formData, logo: logoUrl };
            setTemplates(prev => [...prev, newTemplate]);
            showStatus(t('template_saved', { name: name.trim() }));
        }
    };

    const handleLoadTemplate = (templateId: number) => {
        const template = templates.find(t => t.id === templateId);
        if (template) {
            loadFormState(template.data);
            setLogoUrl(template.logo);
            showStatus(t('template_loaded', { name: template.name }));
        }
    };

    const handleDeleteTemplate = (templateId: number) => {
        const template = templates.find(t => t.id === templateId);
        if (template && window.confirm(t('template_delete_confirm', { name: template.name }))) {
            setTemplates(prev => prev.filter(t => t.id !== templateId));
            showStatus(t('template_deleted', { name: template.name }));
        }
    };

    const copyToClipboard = () => {
        navigator.clipboard.writeText(citationToPlainText(formattedCitation)).then(() => {
            showStatus(t('citation_copied'));
        }, () => {
            showStatus(t('copy_error'));
        });
    };

    return (
        <div className="min-h-screen bg-gray-100 dark:bg-gray-900 p-4 font-sans print:bg-white print:p-0">
            <div className="max-w-6xl mx-auto mb-6 print-hidden">
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6 border border-gray-200 dark:border-gray-700">
                    <Header
                        lang={lang}
                        theme={theme}
                        isDownloading={isDownloading}
                        toggleLang={toggleLang}
                        toggleTheme={toggleTheme}
                        handleResetClick={() => setIsConfirmModalOpen(true)}
                        handleSaveTemplate={handleSaveTemplate}
                        handleDownloadPdf={handleDownloadPdf}
                        t={t}
                    />

                    <StatusMessage message={statusMsg} />

                    <TemplateManager
                        templates={templates}
                        handleLoadTemplate={handleLoadTemplate}
                        handleDeleteTemplate={handleDeleteTemplate}
                        t={t}
                    />

                    <CitationHelper
                        citationInput={citationInput}
                        setCitationInput={setCitationInput}
                        formattedCitation={formattedCitation}
                        isCitationLoading={isCitationLoading}
                        handleFetchCitation={handleFetchCitation}
                        copyToClipboard={copyToClipboard}
                        handleStyleChange={setCitationStyle}
                        handleExport={handleExportCitation}
                        citationStyle={citationStyle}
                        hasRecord={citationRecord !== null}
                        importedRecords={importedRecords}
                        activeSourceId={citationRecord?.sourceId ?? null}
                        renderImportedCitation={renderImportedCitation}
                        handleImportFile={handleImportCitationFile}
                        handleSelectImported={handleSelectImported}
                        handleExportAll={handleExportAllCitations}
                        t={t}
                    />

                    <ExportPanel
                        onCopyLatex={transfer.copyLatex}
                        onDownloadLatex={transfer.downloadLatex}
                        onDownloadWorkspace={transfer.downloadWorkspace}
                        onImportWorkspace={transfer.importWorkspace}
                        onCopyShareLink={transfer.copyShareLink}
                        onApplyShareLink={transfer.applyShareLink}
                        canApplyShareLink={transfer.canApplyShareLink}
                        t={t}
                    />

                    <DocumentEditor
                        formData={formData}
                        handleChange={handleChange}
                        logoUrl={logoUrl}
                        handleLogoUpload={handleLogoUpload}
                        handleResetLogo={handleResetLogo}
                        fileInputRef={fileInputRef}
                        handleApplyPreset={handleApplyUniversityPreset}
                        t={t}
                    />

                    <ExtraPages
                        abstractPage={abstractPage}
                        tocPage={tocPage}
                        onToggleAbstract={onToggleAbstract}
                        onChangeAbstract={onChangeAbstract}
                        onToggleToc={onToggleToc}
                        onChangeToc={onChangeToc}
                        onAddTocItem={onAddTocItem}
                        onChangeTocItem={onChangeTocItem}
                        onRemoveTocItem={onRemoveTocItem}
                        t={t}
                    />
                </div>
            </div>

            <DocumentPreview
                formData={formData}
                logoUrl={logoUrl}
                imgError={imgError}
                setImgError={setImgError}
                printAreaRef={printAreaRef}
                printStackRef={printStackRef}
                abstractPage={abstractPage}
                tocPage={tocPage}
                t={t}
            />

            <ResetModal
                isOpen={isConfirmModalOpen}
                onClose={() => setIsConfirmModalOpen(false)}
                onReset={triggerReset}
                t={t}
            />
        </div>
    );
}
