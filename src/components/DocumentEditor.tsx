import React from 'react';
import { Icons } from './Icons';
import { InputField } from './InputField';
import { FormData, Language } from '../types';
import { TranslationKeys } from '../i18n';
import { CONTENT_LANGUAGES } from '../constants';
import { UNIVERSITY_PRESETS } from '../constants/universityPresets';

interface DocumentEditorProps {
    formData: FormData;
    handleChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    contentLanguage: Language;
    onContentLanguageChange: (lang: Language) => void;
    logoUrl: string;
    handleLogoUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
    handleResetLogo: () => void;
    fileInputRef: React.RefObject<HTMLInputElement | null>;
    handleApplyPreset: (id: string) => void;
    t: (key: keyof TranslationKeys) => string;
}

const SectionTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <h3 className="ui-section-title">{children}</h3>
);

export const DocumentEditor: React.FC<DocumentEditorProps> = ({
    formData,
    handleChange,
    contentLanguage,
    onContentLanguageChange,
    logoUrl,
    handleLogoUpload,
    handleResetLogo,
    fileInputRef,
    handleApplyPreset,
    t
}) => {
    return (
        <section className="ui-card" aria-labelledby="document-details-title">
            <h2 id="document-details-title" className="ui-card-title mb-5">
                <Icons.FileText size={17} className="text-faint" />
                {t('section_document')}
            </h2>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-hairline pb-5">
                <div className="grid h-12 w-20 shrink-0 place-items-center overflow-hidden rounded-lg border border-hairline bg-surface-soft">
                    {logoUrl
                        ? <img src={logoUrl} alt={t('university_logo')} className="max-h-10 max-w-16 object-contain" />
                        : <Icons.ImageIcon size={18} className="text-faint" />}
                </div>

                <div className="min-w-0 flex-1 basis-40">
                    <p className="text-xs font-medium text-ink">{t('logo_settings')}</p>
                    <p className="ui-help mt-0.5">{t('logo_help')}</p>
                </div>

                <div className="flex w-full items-center gap-2 sm:w-auto">
                    <label
                        htmlFor="logo-upload"
                        className="btn btn-ghost btn-sm cursor-pointer has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent has-[:focus-visible]:ring-offset-2"
                    >
                        <Icons.Upload size={14} />
                        {logoUrl ? t('change_logo') : t('upload_logo')}
                        <input
                            id="logo-upload"
                            ref={fileInputRef}
                            type="file"
                            className="sr-only"
                            accept="image/*"
                            data-testid="logo-input"
                            onChange={handleLogoUpload}
                        />
                    </label>
                    {logoUrl && (
                        <button
                            type="button"
                            onClick={handleResetLogo}
                            className="btn btn-quiet btn-sm btn-icon hover:text-danger"
                            aria-label={t('reset_logo')}
                            title={t('reset_logo')}
                        >
                            <Icons.RotateCcw size={15} />
                        </button>
                    )}
                </div>
            </div>

            <div className="mt-5 space-y-6">
                <div className="space-y-3">
                    <SectionTitle>{t('top_section')}</SectionTitle>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <label className="flex flex-col gap-1.5">
                            <span className="text-xs font-medium text-muted">{t('content_language')}</span>
                            <select
                                data-testid="content-language"
                                aria-label={t('content_language')}
                                value={contentLanguage}
                                onChange={(e) => onContentLanguageChange(e.target.value as Language)}
                            >
                                {CONTENT_LANGUAGES.map((entry) => (
                                    <option key={entry.id} value={entry.id}>
                                        {entry.label}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <label className="flex flex-col gap-1.5">
                            <span className="text-xs font-medium text-muted">{t('university_preset_label')}</span>
                            <select
                                data-testid="university-preset"
                                defaultValue=""
                                onChange={(e) => {
                                    handleApplyPreset(e.target.value);
                                    e.target.value = "";
                                }}
                            >
                                <option value="">{t('university_preset_placeholder')}</option>
                                {UNIVERSITY_PRESETS.map((preset) => (
                                    <option key={preset.id} value={preset.id}>
                                        {preset.headerLine2} — {preset.city}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <div className="sm:col-span-2">
                            <InputField label={t('university_name')} name="headerLine2" value={formData.headerLine2} onChange={handleChange} />
                        </div>
                        <div className="sm:col-span-2">
                            <InputField label={t('faculty_institute')} name="headerLine3" value={formData.headerLine3} onChange={handleChange} />
                        </div>
                    </div>
                </div>

                <div className="space-y-3 border-t border-hairline pt-5">
                    <SectionTitle>{t('middle_section')}</SectionTitle>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                            <InputField label={t('subject_title')} name="subject" value={formData.subject} onChange={handleChange} />
                        </div>
                        <div className="sm:col-span-2">
                            <InputField label={t('assignment_type')} name="assignmentType" value={formData.assignmentType} onChange={handleChange} />
                        </div>
                    </div>
                </div>

                <div className="space-y-3 border-t border-hairline pt-5">
                    <SectionTitle>{t('details_section')}</SectionTitle>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <InputField label={t('student_name_surname')} name="studentName" value={formData.studentName} onChange={handleChange} />
                        <InputField label={t('student_number')} name="studentNumber" value={formData.studentNumber} onChange={handleChange} />
                        <InputField label={t('advisor_title')} name="advisorLabel" value={formData.advisorLabel} onChange={handleChange} />
                        <InputField label={t('advisor_name_surname')} name="advisorName" value={formData.advisorName} onChange={handleChange} />
                    </div>
                </div>

                <div className="space-y-3 border-t border-hairline pt-5">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <InputField label={t('city')} name="city" value={formData.city} onChange={handleChange} />
                        <InputField label={t('year')} name="year" value={formData.year} onChange={handleChange} />
                    </div>
                </div>
            </div>
        </section>
    );
};
