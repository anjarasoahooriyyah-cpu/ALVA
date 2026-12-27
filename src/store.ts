import { useEffect, useState } from 'react';

import type { Sequence } from './dhikr';
import type { Sealed } from './vault';
import { DEFAULTS, Notify } from './notify';
import { DEFAULT_LAYOUT, Layout } from './layout';
import type { Theme } from './themes';
import type { Creation, Inspiration } from './creative';
import { CATEGORIES, Move, Saving, Wish } from './money';
import type { Checkin, Routine, Workout } from './wellbeing';
import type { OwnWord } from './Languages';
import type { Card } from './srs';
import type { SchoolEvent } from './Calendar';
import type { Block } from './plan';
import type { FocusSession } from './focus';
import type { Habit } from './habits';
import type { Project } from './Projects';
import type { Grade, Subject } from './grades';
import type { Look } from './tasbih3d';

export interface Homework { id: string; subject: string; title: string; due: string; done: boolean; description?: string; priority?: 'haute' | 'normale' | 'basse'; minutes?: number; doing?: boolean }
export interface Data {
  version: 1;
  water: Record<string, number[]>;
  sign: Record<string, boolean>;
  prayers: Record<string, string[]>;
  prayerPause: boolean;
  tasbih: Record<string, number>;
  homework: Homework[];
  vault: Sealed | null;
  journal: Sealed | null;
  routines: Routine[];
  routineLog: Record<string, string[]>;
  checkins: Record<string, Checkin>;
  challenges: Record<string, boolean>;
  workouts: Workout[];
  moves: Move[];
  categories: string[];
  budget: number;
  savings: Saving[];
  wishes: Wish[];
  creations: Creation[];
  inspirations: Inspiration[];
  weeklyNotes: Record<string, string>;
  waterGoal: number;
  waterIce: boolean;
  notify: Notify;
  themes: { id: string; name: string; theme: Theme }[];
  layout: Layout;
  layouts: { id: string; name: string; layout: Layout }[];
  icons: Record<string, string>;
  reading: { surah: number; verse: number } | null;
  quranProgress: Record<string, number>;
  quranNotes: Record<string, string>;
  readLog: { id: string; day: string; surah: number; verse: number }[];
  adhkar: Record<string, string[]>;
  words: OwnWord[];
  cards: Record<string, Card>;
  langLog: Record<string, { right: number; total: number }>;
  lessons: Record<string, boolean>;
  events: SchoolEvent[];
  plans: Record<string, Block[]>;
  habits: Habit[];
  habitLog: Record<string, string[]>;
  projects: Project[];
  focus: FocusSession[];
  grades: Grade[];
  subjects: Subject[];
  goal: number | null;
  sequences: Sequence[];
  sessions: { id: string; day: string; name: string; total: number }[];
  looks: { id: string; name: string; look: Look }[];
  look: Look | null;
  noClass: Record<string, boolean>;
  swapWeek: boolean;
  theme: Theme;
}

export const EMPTY: Data = {
  version: 1, water: {}, sign: {}, prayers: {}, prayerPause: false, tasbih: {}, homework: [], vault: null, journal: null, routines: [], routineLog: {}, checkins: {}, challenges: {}, workouts: [], moves: [], categories: CATEGORIES, budget: 0, savings: [], wishes: [], creations: [], inspirations: [], weeklyNotes: {}, waterGoal: 1500, waterIce: true, notify: DEFAULTS, themes: [], layout: DEFAULT_LAYOUT, layouts: [], icons: {}, reading: null, quranProgress: {}, quranNotes: {}, readLog: [], adhkar: {}, words: [], cards: {}, langLog: {}, lessons: {}, events: [], plans: {}, habits: [], habitLog: {}, projects: [], focus: [], grades: [], subjects: [], goal: null, sequences: [], sessions: [], looks: [], look: null, noClass: {}, swapWeek: false,
  theme: { light: false, opacity: 0.35, violet: '#7b3fd1', accent: '#e3a13b' },
};

const KEY = 'alva-v1';
const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** Refuse un fichier qui n'a pas la forme d'une sauvegarde ALVA. */
export function parseData(text: string): Data {
  const raw: unknown = JSON.parse(text);
  if (!isObject(raw) || raw.version !== 1) throw new Error('format');
  for (const [k, ref] of Object.entries(EMPTY)) {
    const v = raw[k];
    if (v === undefined) continue;
    if (ref === null) { if (v !== null && !isObject(v) && !(k === 'goal' && typeof v === 'number')) throw new Error('format'); continue; }
    if (Array.isArray(ref) ? !Array.isArray(v) : isObject(ref) ? !isObject(v) : typeof v !== typeof ref) throw new Error('format');
  }
  const data = raw as Partial<Data>;
  return { ...EMPTY, ...data, theme: { ...EMPTY.theme, ...data.theme }, layout: { ...DEFAULT_LAYOUT, ...data.layout }, notify: { ...DEFAULTS, ...data.notify, on: { ...DEFAULTS.on, ...data.notify?.on }, times: { ...DEFAULTS.times, ...data.notify?.times } } };
}

function load(): { data: Data; broken: boolean } {
  try {
    const text = localStorage.getItem(KEY);
    return { data: text ? parseData(text) : EMPTY, broken: false };
  } catch {
    return { data: EMPTY, broken: true };
  }
}

export function useStore() {
  const [initial] = useState(load);
  const [data, setData] = useState<Data>(initial.data);
  const [error, setError] = useState(initial.broken ? 'Impossible de lire les données enregistrées. Rien ne sera écrasé.' : '');
  const [locked, setLocked] = useState(initial.broken);

  useEffect(() => {
    if (locked) return;
    try { localStorage.setItem(KEY, JSON.stringify(data)); setError(''); }
    catch { setError('Enregistrement impossible sur cet appareil.'); }
  }, [data, locked]);

  // Deux onglets ouverts : reprendre ce que l'autre a écrit.
  useEffect(() => {
    const sync = (e: StorageEvent) => {
      if (e.key === KEY && e.newValue) try { setData(parseData(e.newValue)); } catch { /* ignoré */ }
    };
    addEventListener('storage', sync);
    return () => removeEventListener('storage', sync);
  }, []);

  const update = (f: (d: Data) => Partial<Data>) => setData((d) => ({ ...d, ...f(d) }));
  const restore = (d: Data) => { setLocked(false); setData(d); };
  return { data, setData, update, restore, error, locked };
}
