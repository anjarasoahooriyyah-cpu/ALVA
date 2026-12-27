import { describe, expect, it } from 'vitest';
import { DEFAULT_LAYOUT, move, ordered, width } from './layout';
import { contrast, isHex } from './themes';

describe('personnalisation', () => {
  it('déplace un widget sans en perdre', () => {
    const next = move(DEFAULT_LAYOUT, 'eau', -1);
    expect(ordered(next).slice(0, 2)).toEqual(['eau', 'journee']);
    expect(ordered(next)).toHaveLength(ordered(DEFAULT_LAYOUT).length);
    expect(move(DEFAULT_LAYOUT, 'journee', -1)).toBe(DEFAULT_LAYOUT);
    expect(width({ ...DEFAULT_LAYOUT, size: { prieres: 1 } }, 'prieres')).toBe(2);
  });
  it('vérifie les codes et la lisibilité', () => {
    expect(isHex('#1a0b33')).toBe(true);
    expect(isHex('#abc')).toBe(false);
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21);
  });
});
