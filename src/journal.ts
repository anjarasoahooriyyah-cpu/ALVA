export interface Entry { date: string; text: string; quote: string; answer: string; mood: string; sticker: string; tint: string; photos: string[]; updated: number; deleted?: boolean }
export interface Journal { entries: Record<string, Entry>; moods: string[]; moodsUpdated: number }

export const MOODS = ['😊 Joyeuse', '😌 Calme', '🤩 Motivée', '😴 Fatiguée', '😟 Stressée', '😢 Triste', '😠 En colère'];
export const STICKERS = ['', '🌸', '⭐', '🌙', '🦋', '💜', '☕', '🌿', '✨'];
export const TINTS: [string, string][] = [['', 'Verre'], ['123 63 209', 'Violet'], ['227 161 59', 'Ambre'], ['214 90 140', 'Rose'], ['60 140 190', 'Bleu'], ['70 150 110', 'Vert']];
export const QUESTIONS = [
  'De quoi es-tu reconnaissante aujourd’hui ?',
  'Qu’est-ce qui t’a fait sourire ?',
  'Qu’as-tu appris aujourd’hui ?',
  'Qu’est-ce qui a été difficile, et qu’est-ce qui t’a aidée ?',
  'De quoi es-tu fière, même un tout petit peu ?',
  'Qu’aimerais-tu faire demain ?',
  'Quel moment voudrais-tu garder en mémoire ?',
];

export const EMPTY_JOURNAL: Journal = { entries: {}, moods: MOODS, moodsUpdated: 0 };
export const blank = (date: string): Entry => ({ date, text: '', quote: '', answer: '', mood: '', sticker: '', tint: '', photos: [], updated: 0 });
export const question = (date: string) => QUESTIONS[Math.floor(Date.parse(date) / 864e5) % QUESTIONS.length];
export const filled = (e?: Entry) => !!e && !e.deleted && !!(e.text.trim() || e.quote.trim() || e.answer.trim() || e.mood || e.sticker || e.photos.length);

/** Réunit deux copies : pour chaque jour, la version la plus récente gagne. */
export function combine(a: Journal, b: Journal): Journal {
  const entries = { ...a.entries };
  for (const [k, e] of Object.entries(b.entries)) if (!entries[k] || e.updated > entries[k].updated) entries[k] = e;
  const moods = b.moodsUpdated > a.moodsUpdated ? b : a;
  return { entries, moods: moods.moods, moodsUpdated: moods.moodsUpdated };
}

const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export function search(j: Journal, text: string): Entry[] {
  const q = fold(text.trim());
  if (!q) return [];
  return Object.values(j.entries).filter((e) => filled(e) && fold(`${e.text} ${e.quote} ${e.answer} ${e.mood}`).includes(q)).sort((a, b) => b.date.localeCompare(a.date));
}
