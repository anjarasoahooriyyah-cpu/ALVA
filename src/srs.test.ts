import { describe, expect, it } from 'vitest';
import { LANGS, Lang, TEXTS, baseWords } from './langContent';
import { isDue, normalise, review } from './srs';

const now = new Date(2027, 0, 4);
describe('répétition espacée', () => {
  it('un mot su revient de plus en plus tard', () => {
    const a = review(undefined, true, now);
    expect(a).toEqual({ box: 1, due: '2027-01-05' });
    expect(review(a, true, now).due).toBe('2027-01-07');
  });
  it('un mot raté revient le jour même', () => expect(review({ box: 4, due: '2027-02-01' }, false, now)).toEqual({ box: 0, due: '2027-01-04' }));
  it('à revoir ou non', () => expect([isDue(undefined, '2027-01-04'), isDue({ box: 1, due: '2027-01-05' }, '2027-01-04')]).toEqual([true, false]));
});
describe('réponses écrites', () => {
  it('tolère accents, articles et voyelles arabes', () => {
    expect(normalise('Adios')).toBe(normalise('adiós'));
    expect(normalise('casa')).toBe(normalise('la casa'));
    expect(normalise('كتاب')).toBe(normalise('كِتَاب'));
    expect(normalise('grand')).not.toBe(normalise('big'));
  });
});
describe('contenu', () => {
  it('complet et sans doublon dans chaque langue', () => {
    for (const lang of Object.keys(LANGS) as Lang[]) {
      const words = baseWords(lang).map((w) => w.word);
      expect(new Set(words).size).toBe(words.length);
      for (const t of TEXTS[lang]) expect(t.choices[t.answer]).toBeTruthy();
    }
  });
});
