import { dayKey, mondayOf } from './logic';
import { addDays, doneInWeek, planned, weekGoal } from './habits';
import { on20 } from './grades';
import type { Data } from './store';

export type Period = 'jour' | 'semaine' | 'mois';

/** Les jours d'une période passée ou en cours (`ago` = 0 pour la période actuelle), sans les jours à venir. */
export function periodDays(period: Period, now: Date, ago = 0): string[] {
  let first: Date, length: number;
  if (period === 'jour') { first = addDays(now, -ago); length = 1; }
  else if (period === 'semaine') { first = addDays(mondayOf(now), -7 * ago); length = 7; }
  else { first = new Date(now.getFullYear(), now.getMonth() - ago, 1); length = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate(); }
  const today = dayKey(now);
  return Array.from({ length }, (_, i) => dayKey(addDays(first, i))).filter((d) => d <= today);
}

const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);

export function stats(data: Data, days: string[]) {
  const set = new Set(days);
  const has = (d: string) => set.has(d);
  const grades = data.grades.filter((g) => has(g.date));
  const habitsPlanned = sum(days.map((d) => data.habits.filter((h) => (h.freq === 'daily' || h.freq === 'days') && planned(h, new Date(`${d}T00:00`))).length));
  const homework = data.homework.filter((h) => has(h.due));
  return {
    homeworkDone: homework.filter((h) => h.done).length, homeworkDue: homework.length,
    grades: grades.length, average: grades.length ? sum(grades.map((g) => on20(g) * g.coef)) / sum(grades.map((g) => g.coef)) : null,
    focus: sum(data.focus.filter((f) => has(f.day)).map((f) => f.minutes)),
    words: sum(Object.entries(data.langLog).filter(([k]) => has(k.slice(0, 10))).map(([, v]) => v.total)),
    sign: days.filter((d) => data.sign[d]).length,
    prayers: sum(days.map((d) => data.prayers[d]?.length ?? 0)),
    tasbih: sum(days.map((d) => data.tasbih[d] ?? 0)) + sum(data.sessions.filter((s) => has(s.day)).map((s) => s.total)),
    quran: data.readLog.filter((r) => has(r.day)).length,
    habits: sum(days.map((d) => data.habitLog[d]?.filter((id) => data.habits.some((h) => h.id === id)).length ?? 0)), habitsPlanned,
    routines: sum(days.map((d) => data.routineLog[d]?.length ?? 0)),
    sessions: data.workouts.filter((w) => has(w.day)).length,
    moved: sum(data.workouts.filter((w) => has(w.day)).map((w) => w.minutes)),
    water: sum(days.map((d) => sum(data.water[d] ?? []))),
    challenges: days.filter((d) => data.challenges[d]).length,
  };
}
export type Stats = ReturnType<typeof stats>;

/** Nombre de choses faites un jour donné, pour le graphique. */
export function activity(data: Data, day: string) {
  const s = stats(data, [day]);
  return s.homeworkDone + s.habits + s.prayers + s.routines + s.sessions + s.sign + s.challenges + s.quran + Number(s.focus > 0) + Number(s.words > 0);
}

export function wins(s: Stats): string[] {
  const n = (v: number, one: string, many: string) => v > 0 && `${v} ${v > 1 ? many : one}`;
  return [
    n(s.homeworkDone, 'devoir terminé', 'devoirs terminés'),
    n(s.focus, 'minute de concentration', 'minutes de concentration'),
    n(s.words, 'mot révisé', 'mots révisés'),
    n(s.sign, 'jour de langue des signes', 'jours de langue des signes'),
    n(s.prayers, 'prière cochée', 'prières cochées'),
    n(s.habits, 'habitude réalisée', 'habitudes réalisées'),
    n(s.sessions, 'moment de mouvement', 'moments de mouvement'),
    n(s.challenges, 'petit défi relevé', 'petits défis relevés'),
  ].filter((x): x is string => !!x);
}

export interface Advice { text: string; habit?: { id: string; times: number; label: string } }
/** Propositions seulement : rien n'est changé sans validation. */
export function advice(data: Data, now: Date): Advice[] {
  const out: Advice[] = [];
  const today = dayKey(now), soon = dayKey(addDays(now, 3));
  for (const h of data.habits) {
    if (h.freq !== 'weekly') continue;
    const goal = weekGoal(h)!;
    const last = [1, 2].map((w) => doneInWeek(h.id, data.habitLog, now, w));
    // Seulement si l'habitude a été pratiquée : on ne juge pas une habitude qui vient d'être créée.
    if (goal > 1 && last.every((v) => v > 0 && v < goal / 2)) out.push({ text: `« ${h.name} » : un objectif plus léger serait peut-être plus agréable.`, habit: { id: h.id, times: goal - 1, label: `Passer à ${goal - 1} fois par semaine` } });
    else if (goal < 7 && last.every((v) => v >= goal)) out.push({ text: `« ${h.name} » : objectif atteint deux semaines de suite, bravo !`, habit: { id: h.id, times: goal + 1, label: `Essayer ${goal + 1} fois par semaine` } });
  }
  const late = data.homework.filter((h) => !h.done && h.due < today).length;
  if (late) out.push({ text: `${late} devoir(s) ont dépassé leur date. Tu peux les cocher s'ils sont faits, ou leur prévoir un créneau.` });
  if (data.homework.some((h) => !h.done && h.due >= today && h.due <= soon) && !data.plans[today]?.length) out.push({ text: 'Un devoir approche : un planning pour aujourd’hui pourrait aider.' });
  if (data.projects.filter((p) => p.status === 'doing').length > 3) out.push({ text: 'Plusieurs projets sont en cours. En mettre un en pause peut libérer de la place.' });
  return out;
}
