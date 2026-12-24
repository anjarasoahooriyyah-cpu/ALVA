import { describe, expect, it } from 'vitest';
import { merge, sameData } from './merge';
import { Data, EMPTY } from './store';

const d = (x: Partial<Data>): Data => ({ ...EMPTY, ...x });
const hw = (id: string, done = false) => ({ id, subject: 'Maths', title: id, due: '2027-01-08', done });

describe('fusion entre appareils', () => {
  it('première connexion : garde les deux côtés', () => {
    const m = merge(EMPTY, d({ sign: { a: true }, homework: [hw('1')] }), d({ sign: { b: true }, homework: [hw('2')] }));
    expect(m.sign).toEqual({ a: true, b: true });
    expect(m.homework.map((h) => h.id).sort()).toEqual(['1', '2']);
  });
  it('ne ressuscite pas un devoir supprimé', () => {
    const base = d({ homework: [hw('1')] });
    expect(merge(base, d({}), base).homework).toEqual([]);
    expect(merge(base, base, d({})).homework).toEqual([]);
  });
  it('garde un décochage', () => {
    const base = d({ prayers: { j: ['Fajr', 'Asr'] } });
    expect(merge(base, d({ prayers: { j: ['Asr'] } }), d({ prayers: { j: ['Fajr', 'Asr', 'Isha'] } })).prayers.j.sort()).toEqual(['Asr', 'Isha']);
  });
  it('additionne eau et tasbih faits des deux côtés', () => {
    const base = d({ water: { j: [250] }, tasbih: { j: 10 } });
    const m = merge(base, d({ water: { j: [250, 125] }, tasbih: { j: 12 } }), d({ water: { j: [250, 50] }, tasbih: { j: 15 } }));
    expect(m.water.j).toEqual([250, 50, 125]);
    expect(m.tasbih.j).toBe(17);
  });
  it('ignore l’ordre des clés renvoyé par la base', () => expect(sameData({ a: 1, b: 2 }, { b: 2, a: 1 })).toBe(true));
  it('un réglage par défaut ici ne remplace pas celui du compte', () => expect(merge(EMPTY, EMPTY, d({ swapWeek: true })).swapWeek).toBe(true));
});
