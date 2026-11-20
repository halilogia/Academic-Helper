import React, { useMemo, useState } from 'react';
import { Icons } from './Icons';
import { TranslationKeys } from '../i18n';
import { analyseAcademicStyle, fixAcademicStyle, StyleIssueKind } from '../services/richText';

interface StyleCheckerProps {
    /** Plain text of the abstract body. */
    text: string;
    /** Applies the mechanical fixes; the caller re-renders the editor. */
    onFix: (fixedText: string) => void;
    t: (key: keyof TranslationKeys, params?: Record<string, string>) => string;
}

const labelKey = (kind: StyleIssueKind): keyof TranslationKeys =>
    `style_${kind.replace(/-/g, '_')}` as keyof TranslationKeys;

/** Kinds the auto-fixer handles; the rest are reported only. */
const FIXABLE: StyleIssueKind[] = [
    'double-space',
    'space-before-punctuation',
    'space-after-punctuation',
    'repeated-word',
    'straight-quote',
    'hyphen-as-dash',
    'trailing-whitespace',
];

export const StyleChecker: React.FC<StyleCheckerProps> = ({ text, onFix, t }) => {
    const [open, setOpen] = useState(false);
    const findings = useMemo(() => analyseAcademicStyle(text), [text]);
    const fixable = findings.filter((finding) => FIXABLE.includes(finding.kind)).length;

    return (
        <div className="text-xs" data-testid="style-checker">
            <button
                type="button"
                onClick={() => setOpen((value) => !value)}
                data-testid="style-checker-toggle"
                aria-expanded={open}
                className="flex w-full items-center gap-2 rounded-md py-1 text-left font-medium text-muted transition-colors hover:text-ink"
            >
                {findings.length === 0
                    ? <Icons.Check size={13} className="text-success" />
                    : <Icons.Edit size={13} className="text-warning" />}
                {findings.length === 0 ? t('style_clean') : t('style_issues', { count: String(findings.length) })}
                <span aria-hidden="true" className="ml-auto text-[10px] text-faint">{open ? '\u25B4' : '\u25BE'}</span>
            </button>

            {open && (
                <div className="mt-2 space-y-1" data-testid="style-checker-body">
                    {findings.length === 0 && <p className="ui-help">{t('style_clean_hint')}</p>}
                    {findings.slice(0, 20).map((finding, index) => (
                        <p
                            key={`${finding.kind}-${index}`}
                            className="flex items-start gap-2 text-muted"
                        >
                            <span className="shrink-0 font-medium text-ink-soft">
                                {t(labelKey(finding.kind))}
                            </span>
                            <span className="truncate" title={finding.excerpt}>
                                {finding.excerpt}
                            </span>
                        </p>
                    ))}
                    {findings.length > 20 && (
                        <p className="text-faint tabular-nums">+{findings.length - 20}</p>
                    )}

                    {fixable > 0 && (
                        <button
                            type="button"
                            onClick={() => onFix(fixAcademicStyle(text))}
                            data-testid="style-fix"
                            className="btn btn-ghost btn-sm mt-2"
                        >
                            {t('style_fix_button', { count: String(fixable) })}
                        </button>
                    )}
                </div>
            )}
        </div>
    );
};
