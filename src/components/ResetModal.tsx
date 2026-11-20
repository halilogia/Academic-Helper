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
 * A modal dialog: focus moves in on open, Tab cycles inside, Escape closes,
 * the backdrop dismisses it, and the element that had focus is restored.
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
            className="fixed inset-0 z-50 flex items-center justify-center bg-scrim p-4 backdrop-blur-sm print-hidden"
            onKeyDown={onKeyDown}
            onClick={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="reset-modal-title"
                aria-describedby="reset-modal-description"
                className="w-full max-w-sm rounded-2xl border border-hairline bg-surface p-6 shadow-2xl"
            >
                <h3 id="reset-modal-title" className="text-base font-semibold tracking-tight text-ink">
                    {t('confirmation')}
                </h3>
                <p id="reset-modal-description" className="mt-2 text-sm leading-relaxed text-muted">
                    {t('reset_confirmation_text')}
                </p>
                <div className="mt-6 flex justify-end gap-2">
                    <button
                        type="button"
                        onClick={onClose}
                        data-testid="reset-cancel"
                        className="btn btn-ghost"
                    >
                        {t('cancel')}
                    </button>
                    <button
                        type="button"
                        onClick={onReset}
                        data-testid="reset-confirm"
                        className="btn btn-danger"
                    >
                        {t('yes_reset')}
                    </button>
                </div>
            </div>
        </div>
    );
};
