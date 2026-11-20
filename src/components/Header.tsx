import React from 'react';
import { Icons } from './Icons';
import { Language } from '../types';
import { TranslationKeys } from '../i18n';
import { CONTENT_LANGUAGES } from '../constants';

interface HeaderProps {
    lang: Language;
    contentLanguage: Language;
    setContentLanguage: (lang: Language) => void;
    theme: string;
    isDownloading: boolean;
    toggleLang: () => void;
    toggleTheme: () => void;
    handleResetClick: () => void;
    handleSaveTemplate: () => void;
    handleDownloadPdf: () => void;
    t: (key: keyof TranslationKeys) => string;
}

/**
 * A single sticky bar: identity on the left, the one primary action on the
 * right, and everything else as quiet ghost controls. Nothing here competes
 * with the sheet below it.
 */
export const Header: React.FC<HeaderProps> = ({
    lang,
    contentLanguage,
    setContentLanguage,
    theme,
    isDownloading,
    toggleLang,
    toggleTheme,
    handleResetClick,
    handleSaveTemplate,
    handleDownloadPdf,
    t
}) => {
    return (
        <header className="sticky top-0 z-40 border-b border-hairline bg-canvas/85 backdrop-blur-md print-hidden">
            <div className="mx-auto flex w-full max-w-[1080px] flex-wrap items-center gap-x-2 gap-y-2 px-4 py-2.5 sm:px-6">
                <div className="mr-auto flex min-w-0 items-center gap-2.5">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent">
                        <Icons.BookOpen size={16} />
                    </span>
                    <span className="truncate text-[15px] font-semibold tracking-tight text-ink">
                        {t('app_title')}
                    </span>
                </div>

                <div className="flex w-full items-center gap-1.5 sm:w-auto">
                    <button
                        onClick={toggleLang}
                        data-testid="toggle-ui-language"
                        aria-label={t('ui_language')}
                        title={t('ui_language')}
                        className="btn btn-quiet btn-sm gap-1.5 font-semibold tracking-wide"
                    >
                        <Icons.Languages size={14} />
                        {lang === 'tr' ? 'EN' : 'TR'}
                    </button>

                    <label className="flex items-center">
                        <span className="sr-only">{t('content_language')}</span>
                        <select
                            data-testid="content-language"
                            aria-label={t('content_language')}
                            value={contentLanguage}
                            onChange={(e) => setContentLanguage(e.target.value as Language)}
                            className="h-8 min-h-0 w-auto py-0 pr-7 pl-2 text-xs font-medium"
                        >
                            {CONTENT_LANGUAGES.map((entry) => (
                                <option key={entry.id} value={entry.id}>
                                    {entry.label}
                                </option>
                            ))}
                        </select>
                    </label>

                    <button
                        onClick={toggleTheme}
                        data-testid="toggle-theme"
                        aria-label={theme === 'light' ? t('switch_to_dark') : t('switch_to_light')}
                        title={theme === 'light' ? t('switch_to_dark') : t('switch_to_light')}
                        className="btn btn-quiet btn-sm btn-icon"
                    >
                        {theme === 'light' ? <Icons.Moon size={16} /> : <Icons.Sun size={16} />}
                    </button>

                    <span className="mx-1 hidden h-5 w-px bg-hairline sm:block" aria-hidden="true" />

                    <button
                        onClick={handleResetClick}
                        data-testid="reset-open"
                        title={t('reset')}
                        className="btn btn-quiet btn-sm hover:text-danger"
                    >
                        <Icons.RotateCcw size={15} />
                        <span className="hidden sm:inline">{t('reset')}</span>
                    </button>

                    <button
                        onClick={handleSaveTemplate}
                        title={t('save')}
                        className="btn btn-ghost btn-sm"
                    >
                        <Icons.Save size={15} />
                        <span className="hidden sm:inline">{t('save')}</span>
                    </button>

                    <button
                        onClick={handleDownloadPdf}
                        disabled={isDownloading}
                        data-testid="download-pdf"
                        aria-label={isDownloading ? t('generating') : t('download_pdf')}
                        title={isDownloading ? t('generating') : t('download_pdf')}
                        className="btn btn-primary btn-sm ml-auto sm:ml-1"
                    >
                        <Icons.Download size={15} />
                        <span className="hidden sm:inline">
                            {isDownloading ? t('generating') : t('download_pdf')}
                        </span>
                    </button>
                </div>
            </div>
        </header>
    );
};
