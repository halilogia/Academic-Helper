import React, { useCallback, useEffect, useRef } from 'react';
import { Icons } from './Icons';
import { TranslationKeys } from '../i18n';
import { RICH_TEXT_COMMANDS, runRichTextCommand, sanitizeRichText } from '../services/richText';

interface RichTextEditorProps {
    value: string;
    onChange: (html: string) => void;
    ariaLabel: string;
    placeholder?: string;
    minRows?: number;
    t: (key: keyof TranslationKeys) => string;
}

/**
 * A small contenteditable editor. The stored value is always the sanitised
 * HTML, and the DOM is only written from the outside when it differs from what
 * we already hold — otherwise the caret would jump on every keystroke.
 */
export const RichTextEditor: React.FC<RichTextEditorProps> = ({
    value,
    onChange,
    ariaLabel,
    placeholder,
    minRows = 5,
    t,
}) => {
    const ref = useRef<HTMLDivElement>(null);
    const dirty = useRef(false);

    useEffect(() => {
        const node = ref.current;
        if (!node || dirty.current) return;
        const next = sanitizeRichText(value);
        if (node.innerHTML !== next) node.innerHTML = next;
    }, [value]);

    const emit = useCallback(() => {
        const node = ref.current;
        if (!node) return;
        const next = sanitizeRichText(node.innerHTML);
        dirty.current = false;
        if (next !== value) onChange(next);
    }, [onChange, value]);

    const run = (command: string) => (e: React.MouseEvent) => {
        // Keep the selection inside the editor across the toolbar click.
        e.preventDefault();
        const next = runRichTextCommand(command);
        if (next !== null) {
            dirty.current = true;
            onChange(next);
        }
        ref.current?.focus();
    };

    /**
     * Pastes plain text. A browser inserts pasted HTML into the live DOM as it
     * is, so an `onerror` payload would run before the value was ever
     * sanitised; the formatting toolbar is the only way markup gets in.
     */
    const onPaste = (e: React.ClipboardEvent) => {
        e.preventDefault();
        const text = e.clipboardData?.getData('text/plain') ?? '';
        ref.current?.focus();
        document.execCommand('insertText', false, text);
        emit();
    };

    return (
        <div className="overflow-hidden rounded-lg border border-hairline bg-surface transition-shadow focus-within:border-accent focus-within:shadow-[0_0_0_3px_var(--ah-ring)]">
            <div
                role="toolbar"
                aria-label={t('editor_toolbar')}
                className="flex flex-wrap items-center gap-0.5 border-b border-hairline bg-surface-soft px-1.5 py-1"
            >
                {RICH_TEXT_COMMANDS.map((item) => (
                    <button
                        key={item.id}
                        type="button"
                        data-testid={`editor-${item.id}`}
                        onMouseDown={run(item.command)}
                        onClick={run(item.command)}
                        aria-label={t(`editor_${item.id}` as keyof TranslationKeys)}
                        title={t(`editor_${item.id}` as keyof TranslationKeys)}
                        className="grid h-7 w-7 place-items-center rounded text-xs font-semibold text-muted transition-colors hover:bg-surface hover:text-ink"
                    >
                        {item.id === 'bold' ? <strong>B</strong>
                            : item.id === 'italic' ? <em>I</em>
                            : item.id === 'underline' ? <u>U</u>
                            : item.id === 'insertUnorderedList' ? '•'
                            : item.id === 'insertOrderedList' ? '1.'
                            : <Icons.RotateCcw size={12} />}
                    </button>
                ))}
            </div>
            <div
                ref={ref}
                role="textbox"
                aria-multiline="true"
                aria-label={ariaLabel}
                data-testid="rich-text-editor"
                contentEditable
                suppressContentEditableWarning
                onInput={() => { dirty.current = true; emit(); }}
                onPaste={onPaste}
                onBlur={emit}
                data-placeholder={placeholder}
                style={{ minHeight: `${minRows * 1.5}rem` }}
                className="w-full px-3 py-2.5 text-sm leading-relaxed text-ink focus:outline-none empty:before:content-[attr(data-placeholder)] empty:before:text-faint"
            />
        </div>
    );
};
