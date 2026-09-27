export type Language = 'en' | 'tr';

/** Supported bibliography styles. */
export type CitationStyle = 'apa7' | 'mla9' | 'chicago17' | 'ieee' | 'harvard' | 'turabian' | 'gb7714';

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
    /* --- CSL / BibLaTeX fields, preserved verbatim on import --- */
    /** Full date as written in the source (`2021-05-03`), when available. */
    date?: string;
    /** Date of the conference the paper was presented at. */
    eventDate?: string;
    /** Date the online version was consulted (BibLaTeX `urldate`). */
    urlDate?: string;
    /** BCP 47 language tag (BibLaTeX `langid`). */
    language?: string;
    /** Short form used in the running text (BibLaTeX `shorttitle`). */
    shortTitle?: string;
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

export interface AbstractPage {
    enabled: boolean;
    title: string;
    body: string;
    keywords: string;
}

export interface TocItem {
    id: string;
    title: string;
    /** Page label as it should appear in the printed table of contents. */
    page: string;
}

export interface TocPage {
    enabled: boolean;
    title: string;
    items: TocItem[];
}

/**
 * Everything that can be carried between devices. Embedded logo data URLs are
 * intentionally dropped when a snapshot is turned into a share link, see
 * `syncService.ts`.
 */
export interface Workspace {
    version: 1;
    lang: Language;
    /** Language of the document, independent of the interface language. */
    contentLanguage?: Language;
    theme: string;
    form: FormData;
    abstractPage: AbstractPage;
    tocPage: TocPage;
    templates: Template[];
    citations: CitationRecord[];
}

/** A snapshot as it comes back from a file or a link: every field is optional. */
export interface WorkspaceSnapshot {
    lang?: Language;
    contentLanguage?: Language;
    theme?: string;
    form?: Partial<FormData>;
    abstractPage?: Partial<AbstractPage>;
    tocPage?: Partial<TocPage>;
    templates?: Template[];
    citations?: CitationRecord[];
}

export type FormAction =
    | { type: 'UPDATE_FIELD'; field: string; value: string }
    | { type: 'RESET_FORM'; initialState: FormData }
    | { type: 'LOAD_STATE'; state: FormData };