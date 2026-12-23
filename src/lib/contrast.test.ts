import { describe, it, expect } from 'vitest';
import { contrastRatio, readableInk } from './contrast';

describe('contrast', () => {
  it('calcula el ratio WCAG', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 1);
    expect(contrastRatio('#f97316', '#ffffff')).toBeCloseTo(2.8, 1);
  });

  it('elige tinta oscura sobre fondos claros y clara sobre oscuros', () => {
    expect(readableInk('#fbbf24')).toBe('#1b2838');
    expect(readableInk('#3b1d6e')).toBe('#ffffff');
  });

  it('las iniciales (texto grande) superan 3:1 sobre cualquier gris', () => {
    for (let i = 0; i < 256; i++) {
      const bg = '#' + i.toString(16).padStart(2, '0').repeat(3);
      expect(contrastRatio(bg, readableInk(bg))).toBeGreaterThan(3);
    }
  });
});
