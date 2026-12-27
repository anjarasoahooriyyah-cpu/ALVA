import { describe, expect, it } from 'vitest';
import { DEFAULTS, reminders, showTime } from './notify';
import { EMPTY } from './store';

const monday = new Date('2027-01-04T07:00:00'); // semaine A, 08:30 – 15:30
const all = { ...DEFAULTS, on: { planning: true, devoirs: true, prieres: true, habitudes: true, langues: true, eau: true, bilan: true } };

describe('rappels', () => {
  it('retient pendant les cours et le sommeil', () => {
    expect(showTime('13:00', EMPTY, monday)).toBe('15:30');
    expect(showTime('13:00', { ...EMPTY, noClass: { '2027-01-04': true } }, monday)).toBe('13:00');
    expect(showTime('05:00', EMPTY, monday)).toBe('06:00');
    expect(showTime('05:00', EMPTY, monday, true)).toBe('05:00');
    expect(showTime('23:00', EMPTY, monday)).toBeNull();
  });
  it('n’envoie rien par défaut, et ignore les prières en pause', () => {
    expect(reminders(EMPTY, null, monday)).toEqual([]);
    const place = { lat: 48.85, lon: 2.35, method: 'fr12' as const, hanafi: false };
    expect(reminders({ ...EMPTY, notify: all }, place, monday).filter((r) => r.cat === 'prieres')).toHaveLength(5);
    expect(reminders({ ...EMPTY, notify: all, prayerPause: true }, place, monday).some((r) => r.cat === 'prieres')).toBe(false);
  });
});
