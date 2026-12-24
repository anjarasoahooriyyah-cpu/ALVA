import { describe, expect, it } from 'vitest';
import { GUIDED, advance, startRun } from './dhikr';

describe('séquences du tasbih', () => {
  const steps = GUIDED[0].steps;
  const tap = (n: number) => Array.from({ length: n }).reduce<ReturnType<typeof startRun>>((r) => advance(r, steps), startRun('x'));
  it('passe à la formule suivante à 33', () => expect(tap(33)).toMatchObject({ step: 1, count: 0, done: false }));
  it('se termine à 99 et ne compte plus', () => {
    expect(tap(99)).toMatchObject({ step: 2, count: 33, done: true });
    expect(tap(105)).toEqual(tap(99));
  });
});
