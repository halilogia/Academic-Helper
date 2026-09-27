import { TranslationKeys } from './types/i18n';
import { en } from './i18n/en';
import { tr } from './i18n/tr';

export type { TranslationKeys };

export const translations: Record<'en' | 'tr', TranslationKeys> = { en, tr };
