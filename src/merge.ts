import type { Data } from './store';

/**
 * Fusion à trois : `base` = dernier état commun avec le serveur.
 * Ce qui n'a changé que d'un côté est gardé, y compris les suppressions et les décochages.
 */
const same = (a: unknown, b: unknown): boolean => {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  const x = a as Record<string, unknown>, y = b as Record<string, unknown>;
  const keys = Object.keys(x);
  return keys.length === Object.keys(y).length && keys.every((k) => k in y && same(x[k], y[k]));
};

function value<T>(base: T, local: T, remote: T): T {
  if (same(local, base)) return remote;
  return local; // modifié ici (ou des deux côtés) : l'appareil utilisé l'emporte
}

function record<T>(base: Record<string, T>, local: Record<string, T>, remote: Record<string, T>, f: (b: T | undefined, l: T | undefined, r: T | undefined) => T | undefined): Record<string, T> {
  const out: Record<string, T> = {};
  for (const k of new Set([...Object.keys(local), ...Object.keys(remote)])) {
    const v = f(base[k], local[k], remote[k]);
    if (v !== undefined) out[k] = v;
  }
  return out;
}

const list = (b: string[] = [], l: string[] = [], r: string[] = []) =>
  [...new Set([...r, ...l])].filter((x) => (l.includes(x) === b.includes(x) ? r.includes(x) : l.includes(x)));

const water = (b: number[] = [], l: number[] = [], r: number[] = []) => {
  if (same(l, b)) return r;
  if (same(r, b) || same(l, r)) return l;
  return [...r, ...l.slice(b.length)]; // ajouts faits sur les deux appareils
};

const count = (b = 0, l = 0, r = 0) => (l === b ? r : r === b || l === r ? l : Math.max(0, l + r - b));

function items<T extends { id: string }>(base: T[], local: T[], remote: T[]): T[] {
  const index = (a: T[]) => Object.fromEntries(a.map((h) => [h.id, h]));
  return Object.values(record(index(base), index(local), index(remote), value));
}

export function merge(base: Data, local: Data, remote: Data): Data {
  return {
    ...remote, // garde les champs ajoutés par une version plus récente
    version: 1,
    water: record(base.water, local.water, remote.water, water),
    sign: record(base.sign, local.sign, remote.sign, value),
    prayers: record(base.prayers, local.prayers, remote.prayers, list),
    prayerPause: value(base.prayerPause, local.prayerPause, remote.prayerPause),
    tasbih: record(base.tasbih, local.tasbih, remote.tasbih, count),
    homework: items(base.homework, local.homework, remote.homework),
    grades: items(base.grades, local.grades, remote.grades),
    subjects: items(base.subjects, local.subjects, remote.subjects),
    goal: value(base.goal, local.goal, remote.goal),
    habits: items(base.habits, local.habits, remote.habits),
    habitLog: record(base.habitLog, local.habitLog, remote.habitLog, list),
    projects: items(base.projects, local.projects, remote.projects),
    focus: items(base.focus, local.focus, remote.focus),
    events: items(base.events, local.events, remote.events),
    plans: record(base.plans, local.plans, remote.plans, value),
    words: items(base.words, local.words, remote.words),
    cards: record(base.cards, local.cards, remote.cards, value),
    langLog: record(base.langLog, local.langLog, remote.langLog, value),
    lessons: record(base.lessons, local.lessons, remote.lessons, value),
    reading: value(base.reading, local.reading, remote.reading),
    quranProgress: record(base.quranProgress, local.quranProgress, remote.quranProgress, value),
    quranNotes: record(base.quranNotes, local.quranNotes, remote.quranNotes, value),
    readLog: items(base.readLog, local.readLog, remote.readLog),
    adhkar: record(base.adhkar, local.adhkar, remote.adhkar, list),
    vault: value(base.vault, local.vault, remote.vault),
    journal: value(base.journal, local.journal, remote.journal),
    routines: items(base.routines, local.routines, remote.routines),
    routineLog: record(base.routineLog, local.routineLog, remote.routineLog, list),
    checkins: record(base.checkins, local.checkins, remote.checkins, value),
    challenges: record(base.challenges, local.challenges, remote.challenges, value),
    workouts: items(base.workouts, local.workouts, remote.workouts),
    moves: items(base.moves, local.moves, remote.moves),
    categories: list(base.categories, local.categories, remote.categories),
    budget: value(base.budget, local.budget, remote.budget),
    savings: items(base.savings, local.savings, remote.savings),
    wishes: items(base.wishes, local.wishes, remote.wishes),
    creations: items(base.creations, local.creations, remote.creations),
    inspirations: items(base.inspirations, local.inspirations, remote.inspirations),
    weeklyNotes: record(base.weeklyNotes, local.weeklyNotes, remote.weeklyNotes, value),
    waterGoal: value(base.waterGoal, local.waterGoal, remote.waterGoal),
    waterIce: value(base.waterIce, local.waterIce, remote.waterIce),
    notify: value(base.notify, local.notify, remote.notify),
    themes: items(base.themes, local.themes, remote.themes),
    layout: value(base.layout, local.layout, remote.layout),
    layouts: items(base.layouts, local.layouts, remote.layouts),
    icons: record(base.icons, local.icons, remote.icons, value),
    sequences: items(base.sequences, local.sequences, remote.sequences),
    sessions: items(base.sessions, local.sessions, remote.sessions),
    looks: items(base.looks, local.looks, remote.looks),
    look: value(base.look, local.look, remote.look),
    noClass: record(base.noClass, local.noClass, remote.noClass, value),
    swapWeek: value(base.swapWeek, local.swapWeek, remote.swapWeek),
    theme: value(base.theme, local.theme, remote.theme),
  };
}

export const sameData = same;
