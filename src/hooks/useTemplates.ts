import { useCallback, useEffect, useState } from 'react';

import { TranslationKeys } from '../i18n';
import { FormData, Template } from '../types';
import { TEMPLATES_KEY } from '../constants';

type T = (key: keyof TranslationKeys, params?: Record<string, string>) => string;

export interface UseTemplatesOptions {
    form: FormData;
    logo: string;
    loadFormState: (data: FormData) => void;
    setLogo: (logo: string) => void;
    t: T;
    showStatus: (message: string) => void;
}

/** Cover presets, persisted in LocalStorage under `academicHelperTemplates`. */
export function useTemplates({ form, logo, loadFormState, setLogo, t, showStatus }: UseTemplatesOptions) {
    const [templates, setTemplates] = useState<Template[]>(() => {
        const saved = localStorage.getItem(TEMPLATES_KEY);
        return saved ? JSON.parse(saved) : [];
    });

    useEffect(() => {
        localStorage.setItem(TEMPLATES_KEY, JSON.stringify(templates));
    }, [templates]);

    const handleSaveTemplate = useCallback(() => {
        const name = prompt(t('enter_template_name'));
        if (!name || !name.trim()) return;
        const clean = name.trim();
        setTemplates((prev) => [...prev, { id: Date.now(), name: clean, data: form, logo }]);
        showStatus(t('template_saved', { name: clean }));
    }, [form, logo, t, showStatus]);

    const handleLoadTemplate = useCallback(
        (templateId: number) => {
            const template = templates.find((item) => item.id === templateId);
            if (!template) return;
            loadFormState(template.data);
            setLogo(template.logo);
            showStatus(t('template_loaded', { name: template.name }));
        },
        [templates, loadFormState, setLogo, t, showStatus],
    );

    const handleDeleteTemplate = useCallback(
        (templateId: number) => {
            const template = templates.find((item) => item.id === templateId);
            if (!template) return;
            if (!window.confirm(t('template_delete_confirm', { name: template.name }))) return;
            setTemplates((prev) => prev.filter((item) => item.id !== templateId));
            showStatus(t('template_deleted', { name: template.name }));
        },
        [templates, t, showStatus],
    );

    return { templates, setTemplates, handleSaveTemplate, handleLoadTemplate, handleDeleteTemplate };
}
