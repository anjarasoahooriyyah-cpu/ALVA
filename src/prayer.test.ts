import { describe, expect, it } from 'vitest';
import { lastThird, prayerTimes } from './prayer';

const paris = { lat: 48.86, lon: 2.35, method: 'fr12' as const, hanafi: false };

describe('horaires de prière', () => {
  const t = prayerTimes(new Date(2026, 11, 24, 12), paris);
  it('sont dans l’ordre', () => {
    const list = Object.values(t).map((d) => d.getTime());
    expect(list).toEqual([...list].sort((a, b) => a - b));
  });
  it('Dhuhr à Paris le 24 décembre vers 11 h 50 UTC', () => {
    expect(Math.abs(t.Dhuhr.getTime() - Date.UTC(2026, 11, 24, 11, 51))).toBeLessThan(4 * 60000);
  });
  it('Asr hanafite plus tard', () => expect(prayerTimes(new Date(2026, 11, 24, 12), { ...paris, hanafi: true }).Asr > t.Asr).toBe(true));
  it('dernier tiers : un tiers de Maghrib à Fajr', () => {
    const n = lastThird(new Date(2026, 11, 24, 20), paris);
    expect(n.end.getTime() - n.start.getTime()).toBeCloseTo((n.end.getTime() - n.maghrib.getTime()) / 3, -1);
    expect(n.end > new Date(2026, 11, 25)).toBe(true);
  });
});
