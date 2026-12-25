import { describe, expect, it } from 'vitest';
import { challenge, suggest } from './wellbeing';
import { dayKey, mondayOf } from './logic';

const monday = (d: string) => dayKey(mondayOf(new Date(`${d}T00:00`)));

describe('mouvement', () => {
  it('reste doux quand l’énergie est basse', () => {
    expect(suggest('basse', 30).programs).not.toContain('Corps entier sans matériel');
    expect(suggest('haute', 30).programs[0]).toBe('Corps entier sans matériel');
    expect(suggest('moyenne', 2).programs).toEqual([]);
  });
  it('augmente le défi seulement après une semaine réussie', () => {
    expect(challenge([], monday, '2027-01-13').target).toBe(2);
    expect(challenge(['2027-01-04', '2027-01-05', '2027-01-12'], monday, '2027-01-13')).toEqual({ target: 3, done: 1 });
  });
});
