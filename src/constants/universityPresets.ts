/**
 * Ready-made cover header presets for Turkish universities.
 *
 * Only the fields that are unambiguous per institution are filled in: the
 * university name and the city. The `T.C.` line and the faculty / institute
 * line are student-specific, so they are left untouched for the user to fill.
 */

export interface UniversityPreset {
    id: string;
    /** Official institution name, as it is printed on the cover. */
    headerLine2: string;
    city: string;
}

export const UNIVERSITY_PRESETS: UniversityPreset[] = [
    { id: 'odtu', headerLine2: 'ORTA DOĞU TEKNİK ÜNİVERSİTESİ', city: 'ANKARA' },
    { id: 'hacettepe', headerLine2: 'HACETTEPE ÜNİVERSİTESİ', city: 'ANKARA' },
    { id: 'gazi', headerLine2: 'GAZİ ÜNİVERSİTESİ', city: 'ANKARA' },
    { id: 'itu', headerLine2: 'İSTANBUL TEKNİK ÜNİVERSİTESİ', city: 'İSTANBUL' },
    { id: 'boun', headerLine2: 'BOĞAZİÇİ ÜNİVERSİTESİ', city: 'İSTANBUL' },
    { id: 'marmara', headerLine2: 'MARMARA ÜNİVERSİTESİ', city: 'İSTANBUL' },
    { id: 'istanbul', headerLine2: 'İSTANBUL ÜNİVERSİTESİ', city: 'İSTANBUL' },
    { id: 'ege', headerLine2: 'EGE ÜNİVERSİTESİ', city: 'İZMİR' },
];

export const findUniversityPreset = (id: string): UniversityPreset | undefined =>
    UNIVERSITY_PRESETS.find((preset) => preset.id === id);
