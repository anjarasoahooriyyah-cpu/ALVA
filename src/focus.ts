export type Category = 'devoirs' | 'langues' | 'projets' | 'autre';
export interface FocusSession { id: string; day: string; category: Category; label: string; minutes: number }
export interface Timer {
  mode: 'pomodoro' | 'free'; phase: 'work' | 'break'; work: number; rest: number; category: Category; label: string;
  began: number; since: number | null; before: number; // millisecondes
}
export const IDLE: Timer = { mode: 'pomodoro', phase: 'work', work: 25, rest: 5, category: 'devoirs', label: '', began: 0, since: null, before: 0 };

export const elapsed = (t: Timer, now: number) => t.before + (t.since === null ? 0 : Math.max(0, now - t.since));
export const length = (t: Timer) => (t.phase === 'work' ? t.work : t.rest) * 60000;

export const start = (t: Timer, now: number): Timer => ({ ...t, since: now, began: t.began || now });
export const pause = (t: Timer, now: number): Timer => ({ ...t, before: elapsed(t, now), since: null });
const reset = (t: Timer): Timer => ({ ...t, phase: 'work', began: 0, since: null, before: 0 });

export interface Done { id: string; at: number; category: Category; label: string; minutes: number }
const entry = (t: Timer, ms: number, at: number): Done | undefined => {
  const minutes = Math.floor(ms / 60000);
  return minutes >= 1 ? { id: `f-${t.began}`, at, category: t.category, label: t.label, minutes } : undefined;
};

export function stop(t: Timer, now: number): { timer: Timer; done?: Done } {
  return { timer: reset(t), done: t.phase === 'work' ? entry(t, elapsed(t, now), now) : undefined };
}

/** Termine les phases arrivées à leur fin, même si l'application était fermée. */
export function tick(t: Timer, now: number): { timer: Timer; done?: Done } {
  if (t.mode !== 'pomodoro' || t.since === null || elapsed(t, now) < length(t)) return { timer: t };
  const end = t.since + length(t) - t.before;
  if (t.phase === 'break') return { timer: reset(t) };
  const rest: Timer = { ...t, phase: 'break', since: end, before: 0 };
  return { timer: tick(rest, now).timer, done: entry(t, length(t), end) };
}
