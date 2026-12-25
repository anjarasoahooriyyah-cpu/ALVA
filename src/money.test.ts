import { describe, expect, it } from 'vitest';
import { Move, toCents, totals } from './money';

const move = (kind: Move['kind'], cents: number, day: string): Move => ({ id: day + cents, day, kind, cents, category: 'Autre', note: '' });

describe('argent', () => {
  it('lit les montants à la française', () => {
    expect(toCents('12,50')).toBe(1250);
    expect(toCents('1 000 €')).toBe(100000);
    for (const bad of ['', '-3', '0', 'abc', '1,234']) expect(toCents(bad)).toBeNull();
  });
  it('calcule le mois choisi sans erreur d’arrondi', () => {
    const list = [move('recu', 3000, '2027-01-02'), move('depense', 10, '2027-01-03'), move('depense', 20, '2027-01-04'), move('depense', 500, '2026-12-31')];
    expect(totals(list, '2027-01')).toMatchObject({ received: 3000, spent: 30, left: 2970 });
    expect(totals(list).spent).toBe(530);
  });
});
