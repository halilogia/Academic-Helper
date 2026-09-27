export type Language = 'en' | 'tr';

/** Supported bibliography styles. */
export type CitationStyle = 'apa7' | 'mla9' | 'chicago17' | 'ieee';

export type CitationKind = 'article' | 'book';

export interface CitationAuthor {
    /** Family / last name. */
    family: string;
    /** Given / first name(s), without initials. */
    given?: string;
}

export interface CitationRecord {
    kind: CitationKind;
    authors: CitationAuthor[];
    year?: string;
    title: string;
    /** Journal name (article) or Book title container (book). */
    container?: string;
    volume?: string;
    issue?: string;
    pages?: string;
    publisher?: string;
    doi?: string;
    isbn?: string;
    url?: string;
    /** Original identifier the record was resolved from. */
    sourceId: string;
}

export interface FormData {
    headerLine1: string;
    headerLine2: string;
    headerLine3: string;
    subject: string;
    assignmentType: string;
    studentName: string;
    studentNumber: string;
    advisorLabel: string;
    advisorName: string;
    city: string;
    year: string;
}

export interface Template {
    id: number;
    name: string;
    data: FormData;
    logo: string;
}

export type FormAction =
    | { type: 'UPDATE_FIELD'; field: string; value: string }
    | { type: 'RESET_FORM'; initialState: FormData }
    | { type: 'LOAD_STATE'; state: FormData };