import { describe, expect, it } from 'vitest';
import { duration, propose, toMin } from './plan';
import { Data, EMPTY } from './store';

const hw = (id: string, due: string, minutes = 40) => ({ id, subject: 'Maths', title: id, due, done: false, minutes, priority: 'normale' as const });
const data: Data = { ...EMPTY, homework: [hw('b', '2027-01-12'), hw('a', '2027-01-07'), hw('c', '2027-01-20')] };
const work = (b: { kind: string }) => b.kind === 'devoir';

describe('planning proposé', () => {
  it('ne place rien avant la fin de la décompression', () => {
    for (const b of propose(data, new Date(2027, 0, 5), 'haute').blocks) expect(toMin(b.start)).toBeGreaterThanOrEqual(toMin('19:05'));
  });
  it('soirée tardive : 30 minutes de travail au plus, le plus urgent d’abord', () => {
    const r = propose(data, new Date(2027, 0, 6), 'haute');
    expect(r.blocks.filter(work).map((b) => [b.ref, duration(b)])).toEqual([['a', 30]]);
    expect(r.skipped).toHaveLength(2);
  });
  it('contourne un imprévu sans chevauchement', () => {
    const keep = [{ id: 'x', start: '10:00', end: '14:00', title: 'Famille', kind: 'fixe' as const, done: false }];
    const r = propose(data, new Date(2027, 0, 9), 'moyenne', keep);
    expect(r.blocks.length).toBeGreaterThan(0);
    for (const b of r.blocks) expect(b.start >= '14:00').toBe(true);
  });
  it('replanifie à partir de l’heure donnée, sans déborder le soir', () => {
    const r = propose(data, new Date(2027, 0, 9), 'haute', [], '20:30');
    for (const b of r.blocks) { expect(b.start >= '20:30').toBe(true); expect(b.end <= '21:30').toBe(true); }
  });
});
