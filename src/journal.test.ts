import { describe, expect, it } from 'vitest';
import { EMPTY_JOURNAL, blank, combine, filled, search } from './journal';

const day = (date: string, text: string, updated: number) => ({ ...blank(date), text, updated });

describe('journal', () => {
  it('garde la version la plus récente de chaque jour', () => {
    const a = { ...EMPTY_JOURNAL, entries: { '2027-01-01': day('2027-01-01', 'ancien', 1), '2027-01-02': day('2027-01-02', 'ici', 1) } };
    const b = { ...EMPTY_JOURNAL, entries: { '2027-01-01': day('2027-01-01', 'nouveau', 2) } };
    expect(combine(a, b).entries['2027-01-01'].text).toBe('nouveau');
    expect(combine(a, b).entries['2027-01-02'].text).toBe('ici');
  });
  it('cherche sans tenir compte des accents et ignore les pages supprimées', () => {
    const j = { ...EMPTY_JOURNAL, entries: { '2027-01-01': day('2027-01-01', 'Été à la mer', 1), '2027-01-02': { ...day('2027-01-02', 'été', 1), deleted: true } } };
    expect(search(j, 'ete').map((e) => e.date)).toEqual(['2027-01-01']);
    expect(filled(blank('2027-01-03'))).toBe(false);
  });
});
