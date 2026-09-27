import React from 'react';
import { Icons } from './Icons';
import { RichTextEditor } from './RichTextEditor';
import { StyleChecker } from './StyleChecker';
import { AbstractPage, TocItem, TocPage } from '../types';
import { TranslationKeys } from '../i18n';
import { escapeHtml, richTextToRawText } from '../services/richText';

interface ExtraPagesProps {
    abstractPage: AbstractPage;
    tocPage: TocPage;
    onToggleAbstract: (enabled: boolean) => void;
    onChangeAbstract: (field: 'title' | 'body' | 'keywords', value: string) => void;
    onToggleToc: (enabled: boolean) => void;
    onChangeToc: (field: 'title', value: string) => void;
    onAddTocItem: () => void;
    onChangeTocItem: (id: string, field: keyof TocItem, value: string) => void;
    onRemoveTocItem: (id: string) => void;
    t: (key: keyof TranslationKeys) => string;
}

const Toggle: React.FC<{ id: string; label: string; checked: boolean; onChange: (v: boolean) => void }> = ({
    id,
    label,
    checked,
    onChange,
}) => (
    <label htmlFor={id} className="flex items-center gap-2 text-xs font-medium text-gray-700 dark:text-gray-300 cursor-pointer">
        <input
            id={id}
            type="checkbox"
            checked={checked}
            onChange={(e) => onChange(e.target.checked)}
            className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
        />
        {label}
    </label>
);

/** Optional abstract and table-of-contents pages printed after the cover. */
export const ExtraPages: React.FC<ExtraPagesProps> = ({
    abstractPage,
    tocPage,
    onToggleAbstract,
    onChangeAbstract,
    onToggleToc,
    onChangeToc,
    onAddTocItem,
    onChangeTocItem,
    onRemoveTocItem,
    t
}) => {
    return (
        <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700 space-y-4" data-testid="extra-pages">
            <div className="flex flex-wrap gap-4">
                <Toggle
                    id="enable-abstract"
                    label={t('abstract_page')}
                    checked={abstractPage.enabled}
                    onChange={onToggleAbstract}
                />
                <Toggle id="enable-toc" label={t('toc_page')} checked={tocPage.enabled} onChange={onToggleToc} />
            </div>

            {abstractPage.enabled && (
                <div className="space-y-2" data-testid="abstract-fields">
                    <input
                        type="text"
                        value={abstractPage.title}
                        onChange={(e) => onChangeAbstract('title', e.target.value)}
                        placeholder={t('abstract_title')}
                        aria-label={t('abstract_title')}
                        className="w-full px-3 py-2 text-sm bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <RichTextEditor
                        value={abstractPage.body}
                        onChange={(html) => onChangeAbstract('body', html)}
                        ariaLabel={t('abstract_body')}
                        placeholder={t('abstract_body')}
                        minRows={6}
                        t={t}
                    />
                    <StyleChecker
                        text={richTextToRawText(abstractPage.body)}
                        onFix={(fixed) => onChangeAbstract('body', escapeHtml(fixed))}
                        t={t}
                    />
                    <input
                        type="text"
                        value={abstractPage.keywords}
                        onChange={(e) => onChangeAbstract('keywords', e.target.value)}
                        placeholder={t('abstract_keywords')}
                        aria-label={t('abstract_keywords')}
                        className="w-full px-3 py-2 text-sm bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                </div>
            )}

            {tocPage.enabled && (
                <div className="space-y-2" data-testid="toc-fields">
                    <div className="flex items-center gap-2">
                        <input
                            type="text"
                            value={tocPage.title}
                            onChange={(e) => onChangeToc('title', e.target.value)}
                            placeholder={t('toc_title')}
                            aria-label={t('toc_title')}
                            className="flex-1 px-3 py-2 text-sm bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        <button
                            type="button"
                            onClick={onAddTocItem}
                            data-testid="toc-add"
                            className="px-2.5 py-2 text-xs font-medium rounded-md bg-blue-600 hover:bg-blue-700 text-white transition-colors active:scale-95 flex items-center gap-1"
                        >
                            <Icons.Plus size={14} />
                            {t('toc_add_item')}
                        </button>
                    </div>
                    {tocPage.items.map((item) => (
                        <div key={item.id} className="flex items-center gap-2">
                            <input
                                type="text"
                                value={item.title}
                                onChange={(e) => onChangeTocItem(item.id, 'title', e.target.value)}
                                placeholder={t('toc_item_title')}
                                aria-label={t('toc_item_title')}
                                className="flex-1 px-3 py-2 text-sm bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                            <input
                                type="text"
                                value={item.page}
                                onChange={(e) => onChangeTocItem(item.id, 'page', e.target.value)}
                                placeholder={t('toc_item_page')}
                                aria-label={t('toc_item_page')}
                                className="w-20 px-3 py-2 text-sm bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                            <button
                                type="button"
                                onClick={() => onRemoveTocItem(item.id)}
                                aria-label={t('toc_remove_item')}
                                title={t('toc_remove_item')}
                                className="p-2 rounded-md bg-red-100 hover:bg-red-200 text-red-600 border border-red-200 transition-colors"
                            >
                                <Icons.Trash size={14} />
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};
