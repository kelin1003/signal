import { describe, expect, it } from 'vitest';
import { fitOverlay, type Box, type Placement } from '../src/placement.js';
import { fold, matchRanges, searchTerms } from '../src/search-text.js';

const view: Box = { left: 0, top: 0, width: 320, height: 480 };
const button = (left: number, top: number): Box => ({ left, top, width: 80, height: 40 });
const size = { width: 200, height: 120 };

describe('overlay position', () => {
  it('opens below and lines up with the start edge', () => {
    expect(fitOverlay(button(20, 100), size, view, false)).toEqual({ left: 20, top: 146, maxHeight: null });
    expect(fitOverlay(button(220, 100), size, view, true)).toEqual({ left: 100, top: 146, maxHeight: null });
  });

  it('follows the end edge and the center in both directions', () => {
    const anchor = { left: 220, top: 100, width: 80, height: 40 };
    expect(fitOverlay(anchor, size, view, false, { align: 'end' }).left).toBe(100);
    expect(fitOverlay(button(20, 100), size, view, true, { align: 'end' }).left).toBe(20);
    expect(fitOverlay({ ...anchor, left: 120 }, size, view, true, { align: 'center' }).left).toBe(60);
  });

  it('turns to the opposite side when there is no room', () => {
    expect(fitOverlay(button(20, 430), size, view, false).top).toBe(304);
    expect(fitOverlay(button(20, 10), size, view, false, { side: 'block-start' }).top).toBe(56);
  });

  it('reads inline sides in the direction of the text and turns them', () => {
    const wide = { ...view, width: 1000 };
    const anchor = button(500, 100);
    expect(fitOverlay(anchor, size, wide, false, { side: 'inline-end' }).left).toBe(586);
    expect(fitOverlay(anchor, size, wide, true, { side: 'inline-end' }).left).toBe(294);
    expect(fitOverlay(button(900, 100), size, wide, false, { side: 'inline-end' }).left).toBe(694);
    expect(fitOverlay(button(120, 100), size, view, false, { side: 'inline-end' }).top).toBe(146);
  });

  it('limits the height to the side with more room', () => {
    const tall = { width: 200, height: 900 };
    expect(fitOverlay(button(20, 100), tall, view, false)).toEqual({ left: 20, top: 146, maxHeight: 326 });
    expect(fitOverlay(button(20, 300), tall, view, false)).toEqual({ left: 20, top: 8, maxHeight: 286 });
  });

  it('covers the anchor when neither side has useful room', () => {
    const anchor = { left: 0, top: -100, width: 320, height: 700 };
    expect(fitOverlay(anchor, size, view, false)).toEqual({ left: 8, top: 8, maxHeight: null });
  });

  it('starts at the reading edge when the overlay is wider than the visible area', () => {
    const wide = { width: 400, height: 100 };
    expect(fitOverlay(button(20, 100), wide, view, false).left).toBe(8);
    expect(fitOverlay(button(20, 100), wide, view, true).left).toBe(-88);
  });

  it('stays in the visible area for each side, edge, direction and corner', () => {
    const shifted = { left: 40, top: 60, width: 320, height: 300 };
    for (const side of ['block-end', 'block-start', 'inline-end', 'inline-start'] as const) {
      for (const align of ['start', 'center', 'end'] as const) {
        for (const rtl of [false, true]) {
          for (const left of [0, 40, 150, 280, 400]) {
            for (const top of [0, 60, 180, 320, 500]) {
              for (const height of [60, 200, 900]) {
                const placement: Placement = { side, align };
                const fit = fitOverlay(button(left, top), { width: 200, height }, shifted, rtl, placement);
                const end = fit.top + (fit.maxHeight ?? height);
                const inside = fit.left >= 48 && fit.left + 200 <= 352 && fit.top >= 68 && end <= 352;
                expect(inside, JSON.stringify({ placement, rtl, left, top, height, fit })).toBe(true);
              }
            }
          }
        }
      }
    }
  });
});

describe('search text', () => {
  it('ignores case and accents, with the rules of the language', () => {
    expect(fold('MÁLAGA')).toBe('malaga');
    expect(fold('IĞDIR', 'tr')).toBe('ıgdır');
    expect(fold('İzmir', 'en')).toBe('izmir');
    expect(fold('مَكَّة')).toBe(fold('مكة'));
    expect(fold('कि')).not.toBe(fold('क'));
  });

  it('finds each word in the original text', () => {
    expect(searchTerms('  Málaga 07 ')).toEqual(['malaga', '07']);
    expect(matchRanges('Málaga 07', ['malaga', '07'])).toEqual([[0, 6], [7, 9]]);
    expect(matchRanges('Ma\u0301laga', ['mal'])).toEqual([[0, 4]]);
    expect(matchRanges('North', ['nor', 'orth'])).toEqual([[0, 5]]);
    expect(matchRanges('🛰 North', ['nor'])).toEqual([[3, 6]]);
    expect(matchRanges('North', ['west'])).toEqual([]);
  });
});
