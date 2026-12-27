import { PRAYERS, addMinutes, dayKey, schoolDay } from './logic';
import { planned, weekday } from './habits';
import { prayerTimes } from './prayer';
import type { Method, Place } from './prayer';
import type { Data } from './store';

export const CATEGORIES = {
  planning: 'Planning du jour', devoirs: 'Devoirs et examens', prieres: 'Prières', habitudes: 'Habitudes', langues: 'Langues', eau: 'Eau', bilan: 'Bilan du soir',
} as const;
export type Cat = keyof typeof CATEGORIES;
export type Timed = 'planning' | 'devoirs' | 'habitudes' | 'langues' | 'bilan';
export interface Notify {
  on: Record<Cat, boolean>;
  times: Record<Timed, string[]>; // une heure par jour, lundi en premier ; vide = pas ce jour-là
  waterEvery: number;
  quietClass: boolean;
  sleepFrom: string;
  sleepTo: string;
  prayerAtNight: boolean;
}
const week = (t: string) => Array<string>(7).fill(t);
// Tout est désactivé au départ : on choisit ce qu'on veut recevoir.
export const DEFAULTS: Notify = {
  on: { planning: false, devoirs: false, prieres: false, habitudes: false, langues: false, eau: false, bilan: false },
  times: { planning: week('06:45'), devoirs: week('18:30'), habitudes: week('19:00'), langues: week('19:30'), bilan: week('20:30') },
  waterEvery: 3, quietClass: true, sleepFrom: '22:00', sleepTo: '06:00', prayerAtNight: false,
};

export interface Reminder { id: string; cat: Cat; at: string; show: string | null; text: string; page: string }

const inside = (t: string, from: string, to: string) => (from <= to ? t >= from && t < to : t >= from || t < to);

/** Heure réelle d'affichage : après les cours ou au réveil. `null` = rien aujourd'hui. */
export function showTime(at: string, data: Data, date: Date, night = false): string | null {
  const n = data.notify;
  let t = at;
  if (!night && n.sleepFrom !== n.sleepTo && inside(t, n.sleepFrom, n.sleepTo)) {
    if (t >= n.sleepTo) return null; // tombé le soir, après l'heure du coucher
    t = n.sleepTo;
  }
  const school = data.noClass[dayKey(date)] ? null : schoolDay(date, data.swapWeek);
  if (n.quietClass && school && inside(t, school.start, school.end)) t = school.end;
  return t;
}

const clock = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? 's' : ''}`;

/** Les rappels du jour, d'après ce qui reste à faire. Rien de sensible n'y figure. */
export function reminders(data: Data, place: Place | null, date: Date): Reminder[] {
  const n = data.notify, today = dayKey(date), i = weekday(date);
  const out: Reminder[] = [];
  const add = (cat: Cat, at: string, text: string, page: string, key: string = cat, night = false) => {
    if (at) out.push({ id: `${today}:${key}`, cat, at, show: showTime(at, data, date, night), text, page });
  };
  if (n.on.planning) add('planning', n.times.planning[i], data.plans[today]?.length ? 'Ton planning du jour t’attend.' : 'Envie de préparer ta journée ?', 'organiser');
  if (n.on.devoirs) {
    const tomorrow = dayKey(new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1));
    const due = data.homework.filter((h) => !h.done && (h.due === today || h.due === tomorrow));
    const events = data.events.filter((e) => e.date === tomorrow);
    const parts = [due.length && `${plural(due.length, 'devoir')} à rendre (${[...new Set(due.map((h) => h.subject))].join(', ')})`, events.length && `demain : ${events.map((e) => e.title).join(', ')}`].filter(Boolean);
    if (parts.length) add('devoirs', n.times.devoirs[i], `${parts.join(' · ')}.`, 'ecole');
  }
  if (n.on.prieres && !data.prayerPause && place?.method) {
    const times = prayerTimes(date, place as Place & { method: Method });
    for (const p of PRAYERS) {
      if (data.prayers[today]?.includes(p) || Number.isNaN(times[p].getTime())) continue;
      add('prieres', clock(times[p]), `C’est l’heure de ${p} (${clock(times[p])}).`, 'spiritualite', p, n.prayerAtNight);
    }
  }
  if (n.on.habitudes) {
    const left = data.habits.filter((h) => h.freq !== 'free' && planned(h, date) && !data.habitLog[today]?.includes(h.id)).length;
    if (left) add('habitudes', n.times.habitudes[i], `${plural(left, 'habitude')} possible${left > 1 ? 's' : ''} aujourd’hui.`, 'organiser');
  }
  if (n.on.langues && !Object.keys(data.langLog).some((k) => k.startsWith(today))) add('langues', n.times.langues[i], 'Quelques mots à revoir ?', 'langues');
  if (n.on.eau && n.waterEvery > 0 && (data.water[today] ?? []).reduce((a, b) => a + b, 0) < data.waterGoal) {
    for (let at = addMinutes(n.sleepTo, 180); at > n.sleepTo && at < (n.sleepFrom || '24'); at = addMinutes(at, n.waterEvery * 60)) add('eau', at, 'Un peu d’eau ?', 'eau', `eau-${at}`);
  }
  if (n.on.bilan) add('bilan', n.times.bilan[i], 'Ton bilan du soir est prêt.', 'evolution');
  return out.sort((a, b) => (a.show ?? '99').localeCompare(b.show ?? '99'));
}
