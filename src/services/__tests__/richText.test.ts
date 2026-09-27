import { describe, it, expect } from 'vitest';

import {
    analyseAcademicStyle,
    fixAcademicStyle,
    MAX_RICH_TEXT_LENGTH,
    richTextToLatex,
    richTextToPlainText,
    richTextToRawText,
    sanitizeRichText,
    SENTENCE_LIMIT,
} from '../richText';

describe('sanitizeRichText', () => {
    it('keeps the formatting subset the editor produces', () => {
        const html = '<p>A <strong>bold</strong> and <em>italic</em> line<br>next</p><ul><li>one</li></ul>';
        expect(sanitizeRichText(html)).toBe(
            '<p>A <strong>bold</strong> and <em>italic</em> line<br>next</p><ul><li>one</li></ul>',
        );
    });

    it('drops scripts and their content', () => {
        expect(sanitizeRichText('<p>ok</p><script>alert(1)</script>')).toBe('<p>ok</p>');
        expect(sanitizeRichText('<p>ok</p><style>body{display:none}</style>')).toBe('<p>ok</p>');
    });

    it('drops event handlers and other attributes', () => {
        const dirty = '<p onclick="steal()" onmouseover="x" class="a" id="b">hi</p>';
        expect(sanitizeRichText(dirty)).toBe('<p>hi</p>');
    });

    it('unwraps unknown tags but keeps their text', () => {
        expect(sanitizeRichText('<marquee>scroll</marquee>')).toBe('scroll');
        expect(sanitizeRichText('<custom-element>text</custom-element>')).toBe('text');
    });

    it('keeps only safe link targets', () => {
        expect(sanitizeRichText('<a href="https://x.test">a</a>')).toContain('href="https://x.test"');
        expect(sanitizeRichText('<a href="javascript:alert(1)">a</a>')).toBe('<a>a</a>');
        expect(sanitizeRichText('<a href="data:text/html,x">a</a>')).toBe('<a>a</a>');
    });

    it('adds rel="noopener" to a link that will open in a new tab', () => {
        expect(sanitizeRichText('<a href="https://x.test">a</a>')).toContain('rel="noopener noreferrer"');
    });

    it('escapes text that looks like markup', () => {
        expect(sanitizeRichText('a < b & c > d')).toBe('a &lt; b &amp; c &gt; d');
    });

    it('strips svg and math payloads', () => {
        expect(sanitizeRichText('<svg><script>alert(1)</script></svg>')).toBe('');
        // MathML is an attack surface too, so it is dropped with its content.
        expect(sanitizeRichText('<math><mtext>x</mtext></math>')).toBe('');
    });

    it('degrades over-long input to escaped plain text instead of a broken tag', () => {
        const long = `<p>${'x'.repeat(MAX_RICH_TEXT_LENGTH + 100)}</p>`;
        const cleaned = sanitizeRichText(long);
        expect(cleaned).not.toContain('<p>');
        expect(cleaned.length).toBeLessThanOrEqual(MAX_RICH_TEXT_LENGTH + 64);
    });

    it('is idempotent', () => {
        const once = sanitizeRichText('<p>a <b>b</b></p><script>x</script>');
        expect(sanitizeRichText(once)).toBe(once);
    });
});

describe('richTextToPlainText', () => {
    it('drops the markup and normalises whitespace', () => {
        expect(richTextToPlainText('<p>Hello  <strong>world</strong></p><p>Next</p>')).toBe('Hello world\nNext');
    });

    it('works on raw user text as well', () => {
        expect(richTextToPlainText('Düz metin')).toBe('Düz metin');
    });
});

describe('richTextToRawText', () => {
    it('keeps the block structure', () => {
        expect(richTextToRawText('<p>one</p><p>two</p>')).toBe('one\ntwo\n');
    });

    it('leaves the whitespace exactly as written, so the checker can see it', () => {
        expect(richTextToRawText('<p>bir  iki</p>')).toContain('bir  iki');
        expect(richTextToRawText('<p>satır \nsonraki</p>')).toContain('satır \n');
    });
});

describe('richTextToLatex', () => {
    it('maps emphasis to the matching macros', () => {
        const html = '<p>plain <strong>bold</strong> <em>italic</em> <u>underline</u></p>';
        const tex = richTextToLatex(html);
        expect(tex).toContain('\\textbf{bold}');
        expect(tex).toContain('\\emph{italic}');
        // The article class has no underline, so the text survives without it.
        expect(tex).toContain('underline');
        expect(tex).not.toContain('\\underline');
    });

    it('maps lists to itemize and enumerate', () => {
        const tex = richTextToLatex('<ul><li>bir</li><li>iki</li></ul><ol><li>tek</li></ol>');
        expect(tex).toContain('\\begin{itemize}');
        expect(tex).toContain('\\item bir');
        expect(tex).toContain('\\begin{enumerate}');
        expect(tex).toContain('\\item tek');
    });

    it('maps a line break to a LaTeX break', () => {
        expect(richTextToLatex('bir<br>iki')).toContain('\\\\');
    });

    it('maps superscript and subscript', () => {
        expect(richTextToLatex('<p>x<sup>2</sup></p>')).toContain('\\textsuperscript{2}');
        expect(richTextToLatex('<p>H<sub>2</sub>O</p>')).toContain('\\textsubscript{2}');
    });

    it('escapes the LaTeX specials and writes Turkish letters as macros', () => {
        const tex = richTextToLatex('<p>% 100 & İşletme şirketi için "özgün" çalışma</p>');
        expect(tex).toContain('\\%');
        expect(tex).toContain('\\&');
        expect(tex).toContain('\\.{I}');
        expect(tex).toContain('\\c{s}');
        expect(tex).toContain("\\c{c}");
        expect(tex).not.toContain('<');
    });

    it('never emits markup from the input', () => {
        expect(richTextToLatex('<script>alert(1)</script><p>safe</p>')).not.toContain('alert(1)');
    });
});

describe('analyseAcademicStyle', () => {
    const kinds = (text: string) => analyseAcademicStyle(text).map((finding) => finding.kind);

    it('finds double spaces', () => {
        expect(kinds('bir  iki')).toContain('double-space');
    });

    it('finds a space before punctuation', () => {
        expect(kinds('bir , iki')).toContain('space-before-punctuation');
    });

    it('finds a missing space after a full stop', () => {
        expect(kinds('Bitti.Yeni cümle')).toContain('space-after-punctuation');
    });

    it('finds a repeated word', () => {
        expect(kinds('the the result')).toContain('repeated-word');
        expect(kinds('sonuç ve ve bulgu')).toContain('repeated-word');
    });

    it('finds straight quotes and hyphens used as dashes', () => {
        expect(kinds('"quoted"')).toContain('straight-quote');
        expect(kinds('word - word')).toContain('hyphen-as-dash');
    });

    it('flags trailing whitespace at the end of a line', () => {
        expect(kinds('satır \nsonraki')).toContain('trailing-whitespace');
    });

    it('flags a sentence that runs long', () => {
        const long = `${Array.from({ length: SENTENCE_LIMIT + 5 }, (_, i) => `word${i}`).join(' ')}.`;
        expect(kinds(long)).toContain('long-sentence');
        expect(kinds('Kısa bir cümle.')).not.toContain('long-sentence');
    });

    it('says nothing about clean text', () => {
        expect(kinds('Bu temiz bir cümledir. İkinci cümle de öyle.')).toEqual([]);
    });

    it('quotes the surrounding text so the problem can be found', () => {
        const [finding] = analyseAcademicStyle('başlangıç  ve devam');
        expect(finding.excerpt).toContain('başlangıç');
    });

    it('reports each problem once', () => {
        const findings = analyseAcademicStyle('a  b  c');
        expect(findings.filter((f) => f.kind === 'double-space')).toHaveLength(2);
    });
});

describe('fixAcademicStyle', () => {
    it('applies the mechanical fixes only', () => {
        const fixed = fixAcademicStyle('bir ,  iki "quoted" the the word - word');
        expect(fixed).toContain('bir, iki');
        expect(fixed).toContain('\u201Cquoted\u201D');
        expect(fixed).not.toMatch(/the the/);
        expect(fixed).toContain('word \u2014 word');
    });

    it('leaves the judgement calls alone', () => {
        const long = `${Array.from({ length: SENTENCE_LIMIT + 5 }, (_, i) => `word${i}`).join(' ')}.`;
        expect(fixAcademicStyle(long)).toBe(long);
    });

    it('resolves what the checker reports and only what it reports', () => {
        const messy = 'Bitti.Yeni  cümle ,  the the bir - iki "x"';
        const fixed = fixAcademicStyle(messy);
        const remaining = analyseAcademicStyle(fixed).map((f) => f.kind);
        expect(remaining).not.toContain('double-space');
        expect(remaining).not.toContain('space-after-punctuation');
        expect(remaining).not.toContain('repeated-word');
        expect(remaining).not.toContain('straight-quote');
    });

    it('collapses runs of blank lines', () => {
        expect(fixAcademicStyle('a\n\n\n\nb')).toBe('a\n\nb');
    });

    it('turns a straight apostrophe inside a word into a typographic one', () => {
        expect(fixAcademicStyle("Kant's book")).toBe('Kant\u2019s book');
    });
});
