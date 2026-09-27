/**
 * Rich text helpers for the abstract body.
 *
 * The editor produces HTML, and that HTML ends up in three places: the printed
 * page (rasterised by html2canvas), the LaTeX export, and the workspace
 * snapshot / share link. All three are untrusted-input surfaces, so the HTML is
 * reduced to a small allowlist first and every conversion works on that
 * sanitised subset.
 */

/** A share link can carry at most this much abstract; anything longer degrades to plain text. */
export const MAX_RICH_TEXT_LENGTH = 20_000;

const ELEMENT_NODE = 1;
const TEXT_NODE = 3;

/** Tags that survive sanitising, in the form we know how to convert. */
const KEEP_TAGS = new Set([
    'P', 'DIV', 'BR', 'B', 'STRONG', 'I', 'EM', 'U', 'S', 'DEL', 'A',
    'UL', 'OL', 'LI', 'BLOCKQUOTE', 'H3', 'H4', 'SUP', 'SUB',
]);

/** Tags that are dropped together with their content. */
const DROP_TAGS = new Set([
    'SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'LINK', 'META', 'BASE',
    'FORM', 'INPUT', 'BUTTON', 'SELECT', 'TEXTAREA', 'SVG', 'MATH', 'TEMPLATE',
]);

/** Block-level tags: their boundaries become newlines in the plain text. */
const BLOCK_TAGS = new Set(['P', 'DIV', 'LI', 'H3', 'H4', 'BLOCKQUOTE', 'UL', 'OL', 'BR']);

const SAFE_URL = /^(https?:\/\/|mailto:)/i;

export const escapeHtml = (raw: string): string =>
    raw
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

/** Parses HTML in an inert document: scripts never run, they are only read. */
const parseInert = (html: string): HTMLElement | null => {
    if (typeof DOMParser === 'undefined') return null;
    return new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html').body;
};

const copyAllowed = (source: Node, target: Node, doc: Document): void => {
    source.childNodes.forEach((child) => {
        if (child.nodeType === TEXT_NODE) {
            target.appendChild(doc.createTextNode(child.nodeValue ?? ''));
            return;
        }
        if (child.nodeType !== ELEMENT_NODE) return;

        const element = child as Element;
        const tag = element.tagName.toUpperCase();
        if (DROP_TAGS.has(tag)) return;

        if (!KEEP_TAGS.has(tag)) {
            // Unknown wrapper: keep the text, drop the tag.
            copyAllowed(element, target, doc);
            return;
        }

        const clean = doc.createElement(tag.toLowerCase());
        if (tag === 'A') {
            const href = element.getAttribute('href') ?? '';
            if (SAFE_URL.test(href)) {
                clean.setAttribute('href', href);
                clean.setAttribute('target', '_blank');
                clean.setAttribute('rel', 'noopener noreferrer');
            }
        }
        copyAllowed(element, clean, doc);
        target.appendChild(clean);
    });
};

/** Plain text of an already-sanitised fragment, used for the length guard. */
const textOf = (root: HTMLElement): string => {
    const walk = (node: Node): string => {
        let out = '';
        node.childNodes.forEach((child) => {
            if (child.nodeType === TEXT_NODE) {
                out += child.nodeValue ?? '';
                return;
            }
            if (child.nodeType !== ELEMENT_NODE) return;
            const element = child as Element;
            const tag = element.tagName.toUpperCase();
            out += walk(element);
            if (tag === 'BR' || BLOCK_TAGS.has(tag)) out += '\n';
        });
        return out;
    };
    return walk(root);
};

/**
 * Reduces arbitrary HTML to the allowlist. Everything else is unwrapped or
 * dropped, so the result is safe to inject with `dangerouslySetInnerHTML`.
 * Over-long input degrades to escaped plain text rather than being cut in the
 * middle of a tag.
 */
export const sanitizeRichText = (html: string): string => {
    if (!html) return '';
    const body = parseInert(html);
    if (!body) return escapeHtml(html);

    const doc = body.ownerDocument;
    const target = doc.createElement('div');
    copyAllowed(body, target, doc);

    const cleaned = target.innerHTML;
    if (cleaned.length <= MAX_RICH_TEXT_LENGTH) return cleaned;
    return escapeHtml(textOf(target).slice(0, MAX_RICH_TEXT_LENGTH));
};

/** Plain text for the clipboard, with runs of whitespace collapsed. */
export const richTextToPlainText = (html: string): string => {
    const raw = richTextToRawText(html);
    return raw.replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{2,}/g, '\n').trim();
};

/**
 * Plain text with the block structure but the whitespace left exactly as it was
 * written. The style checker needs this: collapsing spaces first would hide the
 * very problems it is looking for.
 */
export const richTextToRawText = (html: string): string => {
    const body = parseInert(sanitizeRichText(html));
    return body ? textOf(body) : '';
};

const LATEX_TEXT: Record<string, string> = {
    '&': '\\&', '%': '\\%', $: '\\$', '#': '\\#', _: '\\_', '{': '\\{', '}': '\\}',
    '^': '\\textasciicircum{}', '~': '\\textasciitilde{}', '\\': '\\textbackslash{}',
};

/** Turkish letters need macros before the specials, so both run in one pass. */
const LATEX_TR: Record<string, string> = {
    ç: '\\c{c}', Ç: '\\c{C}', ğ: '\\u{g}', Ğ: '\\u{G}', ı: '\\i{}', İ: '\\.{I}',
    ö: '\\"{o}', Ö: '\\"{O}', ş: '\\c{s}', Ş: '\\c{S}', ü: '\\"{u}', Ü: '\\"{U}',
};

// Order matters: straight quotes are LaTeX-ised first, then the specials, and
// only then the Turkish macros — their own quotes must stay single.
export const texText = (raw: string): string =>
    raw
        .replace(/"/g, "''")
        .replace(/[&%$#_{}^~\\]/g, (c) => LATEX_TEXT[c] ?? c)
        .replace(/[çÇğĞıİöÖşŞüÜ]/g, (c) => LATEX_TR[c] ?? c);

/** Converts the sanitised subset into LaTeX, the same way the cover does. */
export const richTextToLatex = (html: string): string => {
    const body = parseInert(sanitizeRichText(html));
    if (!body) return texText(html);

    const convert = (node: Node): string => {
        let out = '';
        node.childNodes.forEach((child) => {
            if (child.nodeType === TEXT_NODE) {
                out += texText(child.nodeValue ?? '');
                return;
            }
            if (child.nodeType !== ELEMENT_NODE) return;

            const inner = convert(child as Element);
            switch ((child as Element).tagName.toUpperCase()) {
                case 'BR':
                    out += ' \\\\\n';
                    break;
                case 'B':
                case 'STRONG':
                    out += `\\textbf{${inner}}`;
                    break;
                case 'I':
                case 'EM':
                    out += `\\emph{${inner}}`;
                    break;
                case 'U':
                case 'S':
                case 'DEL':
                    // The article class has no underline; keep the text.
                    out += inner;
                    break;
                case 'SUP':
                    out += `\\textsuperscript{${inner}}`;
                    break;
                case 'SUB':
                    out += `\\textsubscript{${inner}}`;
                    break;
                case 'UL':
                    out += `\n\\begin{itemize}\n${inner}\\end{itemize}\n`;
                    break;
                case 'OL':
                    out += `\n\\begin{enumerate}\n${inner}\\end{enumerate}\n`;
                    break;
                case 'LI':
                    out += `\n  \\item ${inner}`;
                    break;
                case 'H3':
                case 'H4':
                    out += `\n\\noindent\\textbf{${inner}}\\par\n`;
                    break;
                case 'BLOCKQUOTE':
                    out += `\n\\begin{quote}\n${inner}\\end{quote}\n`;
                    break;
                default:
                    out += inner;
            }
        });
        return out;
    };

    return convert(body)
        .replace(/[ \t]*\n[ \t]*/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
};

// --- Academic style checker --------------------------------------------------

export type StyleIssueKind =
    | 'double-space'
    | 'space-before-punctuation'
    | 'space-after-punctuation'
    | 'repeated-word'
    | 'straight-quote'
    | 'hyphen-as-dash'
    | 'long-sentence'
    | 'trailing-whitespace';

export interface StyleFinding {
    kind: StyleIssueKind;
    /** A short excerpt around the problem. */
    excerpt: string;
}

/** Longest sentence, in words, before the checker complains. */
export const SENTENCE_LIMIT = 45;

const isWordChar = (char: string | undefined) => Boolean(char && /[\p{L}\d]/u.test(char));

/**
 * Objective, language-agnostic checks. Nothing here tries to judge style, only
 * the mechanical mistakes a reader notices.
 */
export const analyseAcademicStyle = (text: string): StyleFinding[] => {
    const findings: StyleFinding[] = [];
    const seen = new Set<string>();
    const push = (kind: StyleIssueKind, index: number, length: number) => {
        const key = `${kind}:${index}`;
        if (seen.has(key)) return;
        seen.add(key);
        findings.push({
            kind,
            excerpt: text
                .slice(Math.max(0, index - 20), Math.min(text.length, index + length + 20))
                .replace(/\s+/g, ' '),
        });
    };

    for (let index = 0; index < text.length; index += 1) {
        const char = text[index];
        if ((char === ' ' || char === '\t') && /[ \t]/.test(text[index + 1] ?? '')) {
            push('double-space', index, 1);
        }
        if (char === '\n' && /[ \t]/.test(text[index - 1] ?? '')) push('trailing-whitespace', index, 1);
        if (isWordChar(text[index - 1]) && /\s/.test(char) && /[,;:.!?]/.test(text[index + 1] ?? '')) {
            push('space-before-punctuation', index + 1, 1);
        }
        if (char === '"' || (char === "'" && !isWordChar(text[index - 1]))) {
            push('straight-quote', index, 1);
        }
        if (char === ' ' && text[index + 1] === '-' && text[index + 2] === ' ') {
            push('hyphen-as-dash', index, 3);
        }
    }

    for (const match of text.matchAll(/\b(\p{L}+)(\s+)\1\b/giu)) {
        if (match.index !== undefined) push('repeated-word', match.index, match[0].length);
    }

    for (const match of text.matchAll(/[.!?](?=[A-ZÇĞİÖŞÜ])/g)) {
        if (match.index !== undefined) push('space-after-punctuation', match.index, 1);
    }

    for (const sentence of text.split(/(?<=[.!?])\s+/)) {
        const words = sentence.trim().split(/\s+/).filter(Boolean);
        if (words.length > SENTENCE_LIMIT) {
            const at = text.indexOf(sentence.trim());
            if (at >= 0) push('long-sentence', at, sentence.trim().length);
        }
    }

    return findings;
};

/** Applies only the mechanical fixes; the judgement calls stay as findings. */
export const fixAcademicStyle = (text: string): string =>
    text
        .replace(/[ \t]{2,}/g, ' ')
        .replace(/[ \t]+([,;:.!?])/g, '$1')
        .replace(/([,;:])(?=[^\s\d])/g, '$1 ')
        .replace(/([.!?])([A-ZÇĞİÖŞÜ])/g, '$1 $2')
        .replace(/(\p{L})(\s+)-(\s+)/gu, '$1 — ')
        .replace(/\b(\p{L}+)(\s+)\1\b/giu, (_match, word: string) => word)
        .replace(/[ \t]+$/gm, '')
        .replace(/[ \t]*\n[ \t]*/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .replace(/(^|[\s([{])"/g, '$1\u201C')
        .replace(/"/g, '\u201D')
        .replace(/(^|[\s([{])'/g, '$1\u2018')
        .replace(/(\p{L})'(\p{L})/gu, '$1\u2019$2')
        .replace(/'/g, '\u2019')
        .trim();

/** The toolbar commands the editor exposes, mapped to the editor command name. */
export const RICH_TEXT_COMMANDS: { id: string; command: string }[] = [
    { id: 'bold', command: 'bold' },
    { id: 'italic', command: 'italic' },
    { id: 'underline', command: 'underline' },
    { id: 'insertUnorderedList', command: 'insertUnorderedList' },
    { id: 'insertOrderedList', command: 'insertOrderedList' },
    { id: 'removeFormat', command: 'removeFormat' },
];

/**
 * Applies an editor command and returns the new HTML, or `null` when the
 * command is unavailable. `document.execCommand` is deprecated but it is the
 * only dependency-free way to do this; the result is sanitised again before it
 * is stored, so the editor's own quirks cannot leak out.
 */
export const runRichTextCommand = (command: string): string | null => {
    if (typeof document === 'undefined') return null;
    try {
        if (!document.execCommand(command, false)) return null;
    } catch {
        return null;
    }
    const active = document.activeElement as HTMLElement | null;
    return active ? sanitizeRichText(active.innerHTML) : null;
};
