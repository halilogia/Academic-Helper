import { useCallback, useState } from 'react';

import { AbstractPage, TocItem, TocPage } from '../types';

export interface UseDocumentPagesOptions {
    defaultAbstractTitle: string;
    defaultTocTitle: string;
}

let tocCounter = 0;
const nextTocId = () => {
    tocCounter += 1;
    return `toc-${tocCounter}`;
};

/**
 * State for the optional pages printed after the cover: an abstract sheet and a
 * table of contents. Both are opt-in, so the default document is still a
 * single A4 page.
 */
export function useDocumentPages({ defaultAbstractTitle, defaultTocTitle }: UseDocumentPagesOptions) {
    const [abstractPage, setAbstractPage] = useState<AbstractPage>({
        enabled: false,
        title: defaultAbstractTitle,
        body: '',
        keywords: '',
    });
    const [tocPage, setTocPage] = useState<TocPage>({ enabled: false, title: defaultTocTitle, items: [] });

    const onToggleAbstract = useCallback((enabled: boolean) => {
        setAbstractPage((prev) => ({ ...prev, enabled }));
    }, []);

    const onChangeAbstract = useCallback((field: 'title' | 'body' | 'keywords', value: string) => {
        setAbstractPage((prev) => ({ ...prev, [field]: value }));
    }, []);

    const onToggleToc = useCallback((enabled: boolean) => {
        setTocPage((prev) => ({ ...prev, enabled }));
    }, []);

    const onChangeToc = useCallback((field: 'title', value: string) => {
        setTocPage((prev) => ({ ...prev, [field]: value }));
    }, []);

    const onAddTocItem = useCallback(() => {
        setTocPage((prev) => ({ ...prev, items: [...prev.items, { id: nextTocId(), title: '', page: '' }] }));
    }, []);

    const onChangeTocItem = useCallback((id: string, field: keyof TocItem, value: string) => {
        setTocPage((prev) => ({
            ...prev,
            items: prev.items.map((item) => (item.id === id ? { ...item, [field]: value } : item)),
        }));
    }, []);

    const onRemoveTocItem = useCallback((id: string) => {
        setTocPage((prev) => ({ ...prev, items: prev.items.filter((item) => item.id !== id) }));
    }, []);

    /** Used when a shared setup is applied. */
    const applyPages = useCallback((next: { abstractPage?: Partial<AbstractPage>; tocPage?: Partial<TocPage> }) => {
        if (next.abstractPage) {
            setAbstractPage({
                enabled: false,
                title: defaultAbstractTitle,
                body: '',
                keywords: '',
                ...next.abstractPage,
            });
        }
        if (next.tocPage) {
            setTocPage({
                enabled: false,
                title: defaultTocTitle,
                ...next.tocPage,
                items: (next.tocPage.items ?? []).map((item) => ({
                    id: item.id || nextTocId(),
                    title: item.title ?? '',
                    page: item.page ?? '',
                })),
            });
        }    }, [defaultAbstractTitle, defaultTocTitle]);

    const resetPages = useCallback(() => {
        setAbstractPage({ enabled: false, title: defaultAbstractTitle, body: '', keywords: '' });
        setTocPage({ enabled: false, title: defaultTocTitle, items: [] });
    }, [defaultAbstractTitle, defaultTocTitle]);

    return {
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
    };
}
