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
        <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4 border-b pb-6">
            <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100 flex items-center gap-2">
                <Icons.BookOpen size={24} className="text-blue-900 dark:text-blue-400" />
                {t('app_title')}
            </h2>
            
            <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto items-center">
                <button
                    onClick={toggleLang}
                    data-testid="toggle-ui-language"
                    aria-label={t('ui_language')}
                    title={t('ui_language')}
                    className="px-3 py-2 rounded-lg bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 font-bold hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
                >
                    {lang === 'tr' ? 'EN' : 'TR'}
                </button>
                <label className="flex items-center gap-1.5 text-xs font-medium text-gray-600 dark:text-gray-300">
                    <span className="sr-only sm:not-sr-only">{t('content_language')}</span>
                    <select
                        data-testid="content-language"
                        aria-label={t('content_language')}
                        value={contentLanguage}
                        onChange={(e) => setContentLanguage(e.target.value as Language)}
                        className="px-2 py-2 rounded-lg bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 border border-gray-300 dark:border-gray-600"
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
                    className="p-3 rounded-full bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
                >
                    {theme === 'light' ? <Icons.Moon size={20} /> : <Icons.Sun size={20} />}
                </button>
                <button
                    onClick={handleResetClick}
                    data-testid="reset-open"
                    className="bg-yellow-500 hover:bg-yellow-600 text-white px-4 py-3 rounded-lg flex items-center justify-center gap-2 transition-colors shadow-md active:scale-95 w-full sm:w-auto cursor-pointer"
                    title={t('reset')}
                >
                    <Icons.RotateCcw size={20} />
                    <span className="font-bold">{t('reset')}</span>
                </button>
                <button
                    onClick={handleSaveTemplate}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-3 rounded-lg flex items-center justify-center gap-2 transition-colors shadow-md active:scale-95 w-full sm:w-auto cursor-pointer"
                    title={t('save')}
                >
                    <Icons.Save size={20} />
                    <span className="font-bold">{t('save')}</span>
                </button>
                <button
                    onClick={handleDownloadPdf}
                    disabled={isDownloading}
                    data-testid="download-pdf"
                    className="bg-green-600 hover:bg-green-700 text-white px-4 py-3 rounded-lg flex items-center justify-center gap-2 transition-colors shadow-md active:scale-95 w-full sm:w-auto cursor-pointer disabled:bg-gray-400 disabled:cursor-not-allowed"
                    title={t('download_pdf')}
                >
                    <Icons.Download size={20} />
                    <span className="font-bold">{isDownloading ? t('generating') : t('download_pdf')}</span>
                </button>
            </div>
        </div>
    );
};