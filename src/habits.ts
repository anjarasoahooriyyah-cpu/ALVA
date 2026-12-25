import { dayKey, mondayOf } from './logic';

export interface Habit { id: string; name: string; description: string; freq: 'daily' | 'days' | 'weekly' | 'free'; days: number[]; times: number }

export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
/** 0 = lundi */
export const weekday = (d: Date) => (d.getDay() + 6) % 7;
export const planned = (h: Habit, d: Date) => h.freq !== 'days' || h.days.includes(weekday(d));
export const weekGoal = (h: Habit) => (h.freq === 'daily' ? 7 : h.freq === 'days' ? h.days.length : h.freq === 'weekly' ? h.times : null);

export function doneInWeek(id: string, log: Record<string, string[]>, now: Date, weeksAgo = 0) {
  const monday = addDays(mondayOf(now), -7 * weeksAgo);
  return [0, 1, 2, 3, 4, 5, 6].filter((i) => log[dayKey(addDays(monday, i))]?.includes(id)).length;
}
export const doneInMonth = (id: string, log: Record<string, string[]>, now: Date) =>
  Object.entries(log).filter(([day, ids]) => day.startsWith(dayKey(now).slice(0, 7)) && ids.includes(id)).length;
