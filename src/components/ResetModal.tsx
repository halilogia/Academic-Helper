import React, { useCallback, useEffect, useRef } from 'react';
import { TranslationKeys } from '../i18n';

interface ResetModalProps {
    isOpen: boolean;
    onClose: () => void;
    onReset: () => void;
    t: (key: keyof TranslationKeys) => string;
}

const FOCUSABLE =
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * A modal dialog: focus moves in on open, Tab cycles inside, Escape closes, and
 * the element that had focus is restored on close.
 */
export const ResetModal: React.FC<ResetModalProps> = ({
    isOpen,
    onClose,
    onReset,
    t
}) => {
    const panelRef = useRef<HTMLDivElement>(null);
    const previouslyFocused = useRef<HTMLElement | null>(null);

    useEffect(() => {
        if (!isOpen) return;

        previouslyFocused.current = document.activeElement as HTMLElement | null;
        panelRef.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus();

        return () => previouslyFocused.current?.focus();
    }, [isOpen]);

    const onKeyDown = useCallback(
        (e: React.KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.stopPropagation();
                onClose();
                return;
            }
            if (e.key !== 'Tab' || !panelRef.current) return;

            const focusable = [...panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
            if (focusable.length === 0) return;

            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        },
        [onClose],
    );

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 print-hidden"
            onKeyDown={onKeyDown}
        >
            <div
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="reset-modal-title"
                aria-describedby="reset-modal-description"
                className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-sm"
            >
                <h3 id="reset-modal-title" className="text-lg font-bold text-gray-900 dark:text-gray-100">
                    {t('confirmation')}
                </h3>
                <p id="reset-modal-description" className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                    {t('reset_confirmation_text')}
                </p>
                <div className="mt-6 flex justify-end gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        data-testid="reset-cancel"
                        className="px-4 py-2 bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-200 rounded-md hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors"
                    >
                        {t('cancel')}
                    </button>
                    <button
                        type="button"
                        onClick={onReset}
                        data-testid="reset-confirm"
                        className="px-4 py-2 bg-yellow-500 text-white rounded-md hover:bg-yellow-600 transition-colors"
                    >
                        {t('yes_reset')}
                    </button>
                </div>
            </div>
        </div>
    );
};
