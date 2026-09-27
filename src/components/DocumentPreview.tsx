import React from 'react';
import { AbstractPage, FormData, TocPage } from '../types';
import { TranslationKeys } from '../i18n';
import { PRINT_STACK_ID } from '../constants';
import { sanitizeRichText } from '../services/richText';

interface DocumentPreviewProps {
    formData: FormData;
    logoUrl: string;
    imgError: boolean;
    setImgError: (value: boolean) => void;
    printAreaRef: React.RefObject<HTMLDivElement | null>;
    printStackRef: React.RefObject<HTMLDivElement | null>;
    abstractPage: AbstractPage;
    tocPage: TocPage;
    t: (key: keyof TranslationKeys) => string;
}

/**
 * The stack is handed to html2pdf as-is, and html2pdf measures its height to
 * work out how many sheets to emit: 1122px per `.ah-page`, so the pages must be
 * flush. The sheets are therefore separated with `outline`, which paints a
 * divider without adding a single pixel of layout height.
 */
const sheetClass =
    'w-full shadow-2xl outline outline-1 -outline-offset-1 outline-gray-300 dark:outline-gray-700 print:shadow-none print:outline-offset-0';

export const DocumentPreview: React.FC<DocumentPreviewProps> = ({
    formData,
    logoUrl,
    imgError,
    setImgError,
    printAreaRef,
    printStackRef,
    abstractPage,
    tocPage,
    t
}) => {
    return (
        <div
            ref={printStackRef}
            id={PRINT_STACK_ID}
            data-testid="print-stack"
            className="flex flex-col items-center"
        >
            <div className={sheetClass}>
                <div id="print-area" ref={printAreaRef} className="ah-page" data-testid="print-page-cover">
                    <div className="mb-6 flex justify-center items-center h-32 w-full overflow-hidden shrink-0 break-words">
                        {!logoUrl ? (
                            <div className="h-24 w-24 border-2 border-dashed border-gray-300 flex items-center justify-center text-gray-400 text-xs text-center p-2 select-none print-hidden" data-html2canvas-ignore="true">
                                {t('no_logo')}
                            </div>
                        ) : imgError ? (
                            <div className="h-24 w-auto flex flex-col items-center justify-center text-red-500 text-xs p-2 border border-red-200 bg-red-50 print-hidden" data-html2canvas-ignore="true">
                                <span>{t('image_load_error')}</span>
                                <span className="text-[10px] text-gray-500 mt-1">{t('please_reupload')}</span>
                            </div>
                        ) : (
                            <img
                                key={logoUrl}
                                src={logoUrl}
                                alt={t('university_logo')}
                                className="h-28 w-auto object-contain"
                                crossOrigin="anonymous"
                                onError={() => setImgError(true)}
                            />
                        )}
                    </div>

                    <div className="flex-1 min-h-0 w-full text-center mb-[1cm] shrink-0 break-words">
                        <div className="text-[16pt] font-bold leading-tight">
                            {formData.headerLine1}
                        </div>
                        <div className="text-[16pt] font-bold leading-tight mt-1">
                            {formData.headerLine2}
                        </div>
                        <div className="text-[16pt] font-bold leading-tight mt-1 uppercase">
                            {formData.headerLine3}
                        </div>
                    </div>

                    <div className="flex-1 min-h-0 w-full text-center mb-[0.8cm] shrink-0 break-words">
                        <div className="text-[14pt] font-bold">
                            {formData.subject}
                        </div>
                    </div>

                    <div className="flex-1 min-h-0 w-full text-center mb-[0.8cm] shrink-0 break-words">
                        <div className="text-[12pt]">
                            {formData.assignmentType}
                        </div>
                    </div>

                    <div className="text-center w-full space-y-[1cm] shrink-0 break-words">
                        <div className="text-[12pt] flex flex-col gap-1">
                            <div>{formData.studentName}</div>
                            <div>{formData.studentNumber}</div>
                        </div>
                        <div className="text-[12pt] flex flex-col gap-1">
                            <div>{formData.advisorLabel}</div>
                            <div>{formData.advisorName}</div>
                        </div>
                    </div>

                    <div className="text-center mt-auto w-full shrink-0 pb-4">
                        <div className="text-[12pt]">
                            {formData.city}
                        </div>
                        <div className="text-[12pt] mt-1">
                            {formData.year}
                        </div>
                    </div>
                </div>
            </div>

            {abstractPage.enabled && (
                <div className={sheetClass}>
                    <section className="ah-page" data-testid="print-page-abstract">
                        <h2 className="text-[16pt] font-bold text-center mb-[1.2cm] shrink-0">
                            {abstractPage.title}
                        </h2>
                        <div
                            className="ah-rich-text w-full flex-1 min-h-0 text-[12pt] leading-relaxed text-justify break-words overflow-hidden"
                            data-testid="abstract-body"
                            dangerouslySetInnerHTML={{ __html: sanitizeRichText(abstractPage.body) }}
                        />
                        {abstractPage.keywords.trim() && (
                            <p className="w-full text-[12pt] mt-[0.8cm] shrink-0">
                                <span className="font-bold italic">{t('keywords')}:</span>{' '}
                                {abstractPage.keywords}
                            </p>
                        )}
                    </section>
                </div>
            )}

            {tocPage.enabled && (
                <div className={sheetClass}>
                    <section className="ah-page" data-testid="print-page-toc">
                        <h2 className="text-[16pt] font-bold text-center mb-[1.2cm] shrink-0">
                            {tocPage.title}
                        </h2>
                        <ol className="w-full flex-1 min-h-0 text-[12pt] overflow-hidden">
                            {tocPage.items.map((item) => (
                                <li
                                    key={item.id}
                                    className="flex items-baseline gap-2 mb-[0.5cm] break-words"
                                >
                                    <span className="flex-1">{item.title}</span>
                                    <span className="w-8 text-right shrink-0">{item.page}</span>
                                </li>
                            ))}
                        </ol>
                    </section>
                </div>
            )}
        </div>
    );
};
