import { describe, expect, it } from 'vitest';
import { IDLE, pause, start, stop, tick } from './focus';
import { Habit, doneInWeek, planned, weekGoal } from './habits';

const min = 60000;
describe('minuteur', () => {
  const t = start(IDLE, 1000);
  it('enchaîne la pause après 25 minutes', () => {
    const r = tick(t, 1000 + 26 * min);
    expect(r.done).toMatchObject({ minutes: 25 });
    expect(r.timer).toMatchObject({ phase: 'break', since: 1000 + 25 * min });
  });
  it('application rouverte bien plus tard : compte une seule fois et s’arrête', () => {
    const r = tick(t, 1000 + 500 * min);
    expect(r.done?.minutes).toBe(25);
    expect(r.timer).toMatchObject({ phase: 'work', since: null, began: 0 });
    expect(tick(r.timer, 1000 + 600 * min).done).toBeUndefined();
  });
  it('ne compte pas le temps en pause', () => {
    const paused = pause(t, 1000 + 10 * min);
    expect(stop(start(paused, 1000 + 60 * min), 1000 + 65 * min).done?.minutes).toBe(15);
  });
  it('minuteur libre sans limite', () => expect(stop(start({ ...IDLE, mode: 'free' }, 1000), 1000 + 90 * min).done?.minutes).toBe(90));
});

describe('habitudes', () => {
  const h: Habit = { id: 'h', name: 'Lire', description: '', freq: 'days', days: [0, 2], times: 1 };
  it('jours choisis', () => {
    expect(planned(h, new Date(2027, 0, 4))).toBe(true);
    expect(planned(h, new Date(2027, 0, 5))).toBe(false);
    expect(weekGoal(h)).toBe(2);
  });
  it('compte la semaine', () => expect(doneInWeek('h', { '2027-01-04': ['h'], '2027-01-10': ['h'], '2027-01-11': ['h'] }, new Date(2027, 0, 8))).toBe(2));
});
