import { describe, expect, it } from 'vitest';
import { addMinutes, dayKey, schoolDay, weekLetter } from './logic';
import { parseData } from './store';

describe('semaines A/B', () => {
  it('la semaine du 4 janvier 2027 est A', () => {
    expect(weekLetter(new Date(2027, 0, 4))).toBe('A');
    expect(weekLetter(new Date(2027, 0, 10, 23, 59))).toBe('A');
  });
  it('alterne avant et après, même au changement d’heure', () => {
    expect(weekLetter(new Date(2027, 0, 11))).toBe('B');
    expect(weekLetter(new Date(2026, 11, 28))).toBe('B');
    expect(weekLetter(new Date(2027, 2, 29))).toBe('A');
  });
  it('peut être corrigée', () => expect(weekLetter(new Date(2027, 0, 4), true)).toBe('B'));
});

describe('journée de cours', () => {
  it('mercredi A : retour 18:50, repos jusqu’à 19:35', () => {
    expect(schoolDay(new Date(2027, 0, 6))).toEqual({ leave: '07:10', start: '08:30', end: '17:30', home: '18:50', restEnd: '19:35' });
  });
  it('rien le week-end', () => expect(schoolDay(new Date(2027, 0, 9))).toBeNull());
});

describe('outils', () => {
  it('date locale', () => expect(dayKey(new Date(2027, 0, 4, 0, 5))).toBe('2027-01-04'));
  it('heures', () => expect(addMinutes('08:30', -80)).toBe('07:10'));
});

describe('sauvegarde', () => {
  it('relit une sauvegarde valide', () => expect(parseData('{"version":1,"sign":{"2027-01-04":true}}').sign['2027-01-04']).toBe(true));
  it('refuse un fichier étranger ou abîmé', () => {
    expect(() => parseData('{"a":1}')).toThrow();
    expect(() => parseData('{"version":1,"homework":{}}')).toThrow();
    expect(() => parseData('abc')).toThrow();
  });
});
