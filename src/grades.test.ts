import { describe, expect, it } from 'vitest';
import { Grade, general, history, impact, needed, subjectStats, subjectTarget } from './grades';

const g = (subject: string, value: number, max = 20, coef = 1, date = '2027-01-05'): Grade => ({ id: subject + value + date, subject, value, max, coef, date, comment: '' });
const grades = [g('Maths', 12, 20, 2), g('maths ', 8, 10, 1, '2027-01-12'), g('Anglais', 16)];
const subjects = [{ id: 'maths', coef: 3, goal: null }];

describe('moyennes', () => {
  const stats = subjectStats(grades, subjects);
  it('par matière, barèmes et coefficients compris', () => expect(stats.find((s) => s.id === 'maths')!.average).toBeCloseTo((12 * 2 + 16) / 3));
  it('générale pondérée', () => expect(general(stats)).toBeCloseTo(((40 / 3) * 3 + 16) / 4));
  it('vide', () => expect(general([])).toBeNull());
  it('évolution par date', () => expect(history(grades, subjects).map((h) => h.average)).toEqual([13, expect.closeTo(14)]));
  it('note nécessaire pour la matière', () => {
    const x = needed({ points: 24, weight: 2 }, 14, 2);
    expect((24 + x * 2) / 4).toBeCloseTo(14);
  });
  it('objectif général traduit en objectif de matière', () => {
    const t = subjectTarget(stats, 'maths', 15);
    expect((t * 3 + 16) / 4).toBeCloseTo(15);
  });
  it('classe les matières les plus influentes', () => expect(impact(stats).map((i) => i.name)).toEqual(['Maths', 'Anglais']));
});
