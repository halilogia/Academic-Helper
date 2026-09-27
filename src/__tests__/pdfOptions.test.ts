import { describe, it, expect } from 'vitest';

import { getPdfOptions, PRINT_STACK_ID } from '../constants';

/**
 * html2pdf slices the raster every 1122px (one `.ah-page`). Any extra height
 * between the pages shifts the content off its slice and yields a blank sheet,
 * so the preview's flex gap has to be collapsed in html2canvas' clone.
 */
describe('getPdfOptions', () => {
    const options = getPdfOptions('cover');

    it('writes a real A4 sheet without margins', () => {
        expect(options.margin).toBe(0);
        expect(options.filename).toBe('cover.pdf');
        expect(options.jsPDF).toMatchObject({ unit: 'mm', format: 'a4', orientation: 'portrait' });
    });

    it('keeps a high-resolution raster that tolerates tainted images', () => {
        expect(options.html2canvas.scale).toBe(2);
        expect(options.html2canvas.useCORS).toBe(true);
        expect(options.html2canvas.allowTaint).toBe(true);
    });

    it('collapses the preview gap on the cloned print stack', () => {
        const stack = document.createElement('div');
        stack.id = PRINT_STACK_ID;
        stack.style.gap = '24px';
        document.body.append(stack);

        try {
            options.html2canvas.onclone?.(document);
            expect(stack.style.gap).toBe('0px');
            expect(stack.style.rowGap).toBe('0px');
        } finally {
            stack.remove();
        }
    });

    it('does nothing when the print stack is absent', () => {
        expect(() => options.html2canvas.onclone?.(document)).not.toThrow();
    });
});
