import React from 'react';
import { Icons } from './Icons';
import { Template } from '../types';
import { TranslationKeys } from '../i18n';

interface TemplateManagerProps {
    templates: Template[];
    handleLoadTemplate: (id: number) => void;
    handleDeleteTemplate: (id: number) => void;
    t: (key: keyof TranslationKeys, params?: Record<string, string>) => string;
}

/** Saved setups sit as one quiet strip above the form, never as a panel. */
export const TemplateManager: React.FC<TemplateManagerProps> = ({
    templates,
    handleLoadTemplate,
    handleDeleteTemplate,
    t
}) => {
    if (templates.length === 0) return null;

    return (
        <div className="mb-4 flex flex-wrap items-center gap-2" data-testid="template-list">
            <span className="ui-section-title mr-1">{t('saved_templates')}</span>
            {templates.map(template => (
                <span
                    key={template.id}
                    className="inline-flex items-center overflow-hidden rounded-full border border-hairline bg-surface shadow-none"
                >
                    <button
                        onClick={() => handleLoadTemplate(template.id)}
                        className="max-w-52 truncate px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-surface-soft"
                    >
                        {template.name}
                    </button>
                    <button
                        onClick={() => handleDeleteTemplate(template.id)}
                        className="border-l border-hairline px-2 py-1.5 text-faint transition-colors hover:bg-surface-soft hover:text-danger"
                        aria-label={t('reset')}
                        title={t('reset')}
                    >
                        <Icons.Trash size={13} />
                    </button>
                </span>
            ))}
        </div>
    );
};
