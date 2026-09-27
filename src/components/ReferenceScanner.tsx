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
        <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700" data-testid="reference-scanner">
            <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-bold text-gray-700 dark:text-gray-200 mr-1">{t('scanner_title')}</h3>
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
                        className="px-3 py-2 text-xs font-medium rounded-md bg-emerald-600 hover:bg-emerald-700 text-white transition-colors active:scale-95 flex items-center gap-1.5"
                    >
                        <Icons.Plus size={14} />
                        {t('scanner_add', { count: String(found.length) })}
                    </button>
                )}
            </div>
            <p className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">{t('scanner_help')}</p>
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
                className="mt-2 w-full px-3 py-2 text-xs bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
            />

            {error && (
                <p role="alert" className="mt-1 text-[11px] text-red-600 dark:text-red-400" data-testid="scanner-error">
                    {error}
                </p>
            )}

            {found.length > 0 && (
                <ul className="mt-2 max-h-32 overflow-y-auto text-[11px] text-gray-600 dark:text-gray-400 space-y-0.5" data-testid="scanner-results">
                    {found.slice(0, 10).map((record) => (
                        <li key={record.sourceId} className="truncate">
                            {record.authors.map((a) => a.family).join(', ') || '—'} · {record.title}
                        </li>
                    ))}
                    {found.length > 10 && <li>+{found.length - 10}</li>}
                </ul>
            )}
        </div>
    );
};
