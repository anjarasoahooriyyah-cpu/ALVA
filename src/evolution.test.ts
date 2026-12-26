import { describe, expect, it } from 'vitest';
import { advice, periodDays, stats } from './evolution';
import { EMPTY } from './store';

const now = new Date('2027-01-20T18:00:00'); // mercredi

describe('mon évolution', () => {
  it('découpe les périodes sans les jours à venir', () => {
    expect(periodDays('semaine', now)).toEqual(['2027-01-18', '2027-01-19', '2027-01-20']);
    expect(periodDays('semaine', now, 1)).toHaveLength(7);
    expect(periodDays('mois', now, 1)).toHaveLength(31);
  });
  it('compte uniquement la période', () => {
    const data = { ...EMPTY, prayers: { '2027-01-19': ['Fajr', 'Asr'], '2027-01-10': ['Fajr'] }, langLog: { '2027-01-20:en': { right: 3, total: 5 } } };
    expect(stats(data, periodDays('semaine', now))).toMatchObject({ prayers: 2, words: 5 });
  });
  it('propose d’alléger sans juger une habitude neuve', () => {
    const habits = [{ id: 'h', name: 'Lire', description: '', freq: 'weekly' as const, days: [], times: 4 }];
    expect(advice({ ...EMPTY, habits }, now)).toEqual([]);
    const habitLog = { '2027-01-05': ['h'], '2027-01-12': ['h'] };
    expect(advice({ ...EMPTY, habits, habitLog }, now)[0].habit?.times).toBe(3);
  });
});
