import React, { useState } from 'react';
import { FileInputButton } from './FileInputButton';
import { Icons } from './Icons';
import { TranslationKeys } from '../i18n';
import { CitationRecord } from '../types';
import { parseReferenceList } from '../services/referenceParser';
import { extractPdfText } from '../services/pdfText';

interface ReferenceScannerProps {
    onAdd: (records: CitationRecord[]) => void;
    t: (key: keyof TranslationKeys, params?: Record<string, string>) => string;
}

const SAMPLE = `References
Yılmaz, A., & Kaya, E. (2021). A study of logic. Felsefe Dergisi, 12(3), 45-67. https://doi.org/10.1234/abc.5678
Kant, I. (1781). Saf aklın eleştirisi. Cambridge Press.`;

type Status = 'idle' | 'scanning';

/**
 * Reads a reference list out of a PDF, or from text the user pastes, and offers
 * the result to the citation library. Everything runs in the browser: the file
 * is never uploaded anywhere.
 */
export const ReferenceScanner: React.FC<ReferenceScannerProps> = ({ onAdd, t }) => {
    const [text, setText] = useState('');
    const [found, setFound] = useState<CitationRecord[]>([]);
    const [status, setStatus] = useState<Status>('idle');
    const [error, setError] = useState('');
    const [added, setAdded] = useState(0);

    const scanText = (value: string) => {
        setError('');
        setAdded(0);
        const records = parseReferenceList(value);
        setFound(records);
        if (records.length === 0) setError(t('scanner_none'));
    };

    const add = () => {
        if (found.length === 0) return;
        onAdd(found);
        setAdded(found.length);
    };

    const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;

        setError('');
        setStatus('scanning');
        extractPdfText(file)
            .then((result) => {
                setStatus('idle');
                if (result.references.trim()) setText(result.references);
                scanText(result.references);
            })
            .catch((cause: unknown) => {
                setStatus('idle');
                setError(cause instanceof Error ? cause.message : t('scanner_failed'));
            });
    };

    return (
        <section className="ui-card" data-testid="reference-scanner" aria-labelledby="scanner-title">
            <div className="mb-1 flex flex-wrap items-center gap-2">
                <h2 id="scanner-title" className="ui-card-title mr-auto">
                    <Icons.FileText size={16} className="text-faint" />
                    {t('scanner_title')}
                </h2>
                <FileInputButton
                    id="reference-pdf-input"
                    testId="reference-pdf-input"
                    label={status === 'scanning' ? t('scanner_reading') : t('scanner_upload')}
                    Icon={Icons.FileText}
                    accept="application/pdf,.pdf"
                    onChange={onFile}
                />
                {found.length > 0 && (
                    <button
                        type="button"
                        onClick={add}
                        data-testid="scanner-add"
                        className="btn btn-ghost btn-sm"
                    >
                        <Icons.Plus size={14} />
                        {t('scanner_add', { count: String(found.length) })}
                    </button>
                )}
            </div>
            <p className="ui-help">{t('scanner_help')}</p>
            <p role="status" aria-live="polite" className="sr-only">
                {added > 0 ? t('scanner_added', { count: String(added) }) : ''}
            </p>

            <textarea
                value={text}
                onChange={(e) => {
                    setText(e.target.value);
                    scanText(e.target.value);
                }}
                placeholder={SAMPLE}
                aria-label={t('scanner_paste')}
                data-testid="scanner-text"
                rows={4}
                className="mt-3 font-mono text-xs"
            />

            {error && (
                <p role="alert" className="mt-2 text-[11px] font-medium text-danger" data-testid="scanner-error">
                    {error}
                </p>
            )}

            {found.length > 0 && (
                <ul className="mt-2 max-h-32 space-y-0.5 overflow-y-auto text-[11px] text-muted" data-testid="scanner-results">
                    {found.slice(0, 10).map((record) => (
                        <li key={record.sourceId} className="truncate">
                            {record.authors.map((a) => a.family).join(', ') || '—'} · {record.title}
                        </li>
                    ))}
                    {found.length > 10 && <li className="tabular-nums">+{found.length - 10}</li>}
                </ul>
            )}
        </section>
    );
};
