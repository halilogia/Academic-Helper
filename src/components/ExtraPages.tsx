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
    <label
        htmlFor={id}
        className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2.5 text-xs font-medium transition-colors ${
            checked
                ? 'border-accent/40 bg-accent-soft text-ink'
                : 'border-hairline bg-surface text-muted hover:border-hairline-strong'
        }`}
    >
        <input
            id={id}
            type="checkbox"
            checked={checked}
            onChange={(e) => onChange(e.target.checked)}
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
        <section className="ui-card" data-testid="extra-pages" aria-labelledby="extra-pages-title">
            <h2 id="extra-pages-title" className="ui-card-title mb-4">
                <Icons.FileText size={17} className="text-faint" />
                {t('section_pages')}
            </h2>

            <div className="flex flex-wrap gap-2">
                <Toggle
                    id="enable-abstract"
                    label={t('abstract_page')}
                    checked={abstractPage.enabled}
                    onChange={onToggleAbstract}
                />
                <Toggle id="enable-toc" label={t('toc_page')} checked={tocPage.enabled} onChange={onToggleToc} />
            </div>

            {abstractPage.enabled && (
                <div className="mt-4 space-y-3" data-testid="abstract-fields">
                    <input
                        type="text"
                        value={abstractPage.title}
                        onChange={(e) => onChangeAbstract('title', e.target.value)}
                        placeholder={t('abstract_title')}
                        aria-label={t('abstract_title')}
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
                    />
                </div>
            )}

            {tocPage.enabled && (
                <div className="mt-4 space-y-2" data-testid="toc-fields">
                    <div className="flex items-center gap-2">
                        <input
                            type="text"
                            value={tocPage.title}
                            onChange={(e) => onChangeToc('title', e.target.value)}
                            placeholder={t('toc_title')}
                            aria-label={t('toc_title')}
                            className="flex-1"
                        />
                        <button
                            type="button"
                            onClick={onAddTocItem}
                            data-testid="toc-add"
                            className="btn btn-ghost btn-sm shrink-0"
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
                                className="flex-1"
                            />
                            <input
                                type="text"
                                value={item.page}
                                onChange={(e) => onChangeTocItem(item.id, 'page', e.target.value)}
                                placeholder={t('toc_item_page')}
                                aria-label={t('toc_item_page')}
                                className="w-20 shrink-0 tabular-nums"
                            />
                            <button
                                type="button"
                                onClick={() => onRemoveTocItem(item.id)}
                                aria-label={t('toc_remove_item')}
                                title={t('toc_remove_item')}
                                className="btn btn-quiet btn-sm btn-icon shrink-0 hover:text-danger"
                            >
                                <Icons.Trash size={15} />
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
};
