import { Language, Template, Workspace, WorkspaceSnapshot } from "../types";

/**
 * Device-to-device sync without a backend.
 *
 * The app is deliberately server-less (see ARCHITECTURE.md Â§5), so "sync" is
 * implemented as a portable snapshot: a JSON file the user can drop in any
 * cloud drive, and a share link that carries the same payload in the URL
 * fragment so it never reaches a server either.
 */

export const WORKSPACE_FILE_SUFFIX = '.ahelper.json';

export const isEmbeddedImage = (value: string): boolean => value.startsWith('data:image/');

const stripImage = <T>(value: T, dropped: { count: number }): T => {
    if (typeof value === 'string' && isEmbeddedImage(value)) {
        dropped.count += 1;
        return '' as unknown as T;
    }
    return value;
};

/** Drops embedded images (usually the logo) from every template. */
export const stripTemplateLogos = (templates: Template[]): { templates: Template[]; dropped: number } => {
    const dropped = { count: 0 };
    return {
        templates: templates.map((template) => ({ ...template, logo: stripImage(template.logo, dropped) })),
        dropped: dropped.count,
    };
};

export const serializeWorkspace = (workspace: Workspace): string => JSON.stringify(workspace, null, 2);

const asRecord = (value: unknown): Record<string, unknown> =>
    typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};

/**
 * Accepts anything that looks like a snapshot and fills in the gaps, so a
 * file written by an older build (or hand-edited) still imports what it can.
 */
export const deserializeWorkspace = (raw: string): WorkspaceSnapshot | null => {
    let parsed: unknown;
    try {
        parsed = JSON.parse(raw);
    } catch {
        return null;
    }
    if (typeof parsed !== 'object' || parsed === null) return null;

    const body = Array.isArray(parsed) ? { templates: parsed } : asRecord(parsed);
    if (body.version !== undefined && body.version !== 1) return null;
    if (body.form === undefined && body.templates === undefined) return null;

    return {
        lang: (body.lang === 'tr' || body.lang === 'en' ? body.lang : undefined) as Language | undefined,
        contentLanguage:
            body.contentLanguage === 'tr' || body.contentLanguage === 'en' ? body.contentLanguage : undefined,
        theme: typeof body.theme === 'string' ? body.theme : undefined,
        form: asRecord(body.form) as Partial<Workspace['form']>,
        abstractPage: asRecord(body.abstractPage) as Partial<Workspace['abstractPage']>,
        tocPage: asRecord(body.tocPage) as Partial<Workspace['tocPage']>,
        templates: Array.isArray(body.templates) ? (body.templates as Template[]) : [],
        citations: Array.isArray(body.citations) ? body.citations : [],
    };
};

const toBase64Url = (text: string): string => {
    const bytes = new TextEncoder().encode(text);
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

const fromBase64Url = (encoded: string): string => {
    const padded = encoded.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(encoded.length / 4) * 4, "=");
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new TextDecoder().decode(bytes);
};

export const SHARE_LINK_PREFIX = '#w=';

/**
 * Encodes a workspace into a URL fragment. Images are dropped so the link stays
 * usable; the caller is told how many were removed.
 */
export const encodeShareLink = (
    workspace: Workspace,
): { url: string; droppedImages: number } => {
    const { templates, dropped } = stripTemplateLogos(workspace.templates);
    const payload = toBase64Url(JSON.stringify({ ...workspace, templates }));
    return { url: `${SHARE_LINK_PREFIX}${payload}`, droppedImages: dropped };
};

export const decodeShareLink = (hash: string): WorkspaceSnapshot | null => {
    const encoded = hash.startsWith(SHARE_LINK_PREFIX) ? hash.slice(SHARE_LINK_PREFIX.length) : hash;
    if (!encoded) return null;
    try {
        return deserializeWorkspace(fromBase64Url(encoded));
    } catch {
        return null;
    }
};

export const workspaceFileName = (form: { subject: string }): string => {
    const slug =
        form.subject
            .replace(/[^a-z0-9_\s-]/gi, '')
            .trim()
            .replace(/\s+/g, '-')
            .toLocaleLowerCase() || 'cover';
    return `${slug}${WORKSPACE_FILE_SUFFIX}`;
};
