import { addDays } from './habits';
import { dayKey } from './logic';

export interface Card { box: number; due: string }
const INTERVALS = [0, 1, 3, 7, 14, 30]; // jours

export function review(card: Card | undefined, right: boolean, now: Date): Card {
  const box = right ? Math.min((card?.box ?? 0) + 1, INTERVALS.length - 1) : 0;
  return { box, due: dayKey(addDays(now, INTERVALS[box])) };
}
export const isDue = (card: Card | undefined, today: string) => !card || card.due <= today;

/** Compare une réponse écrite : majuscules, accents, voyelles arabes et « le/la » ignorés. */
export const normalise = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f\u064B-\u065F\u0670]/g, '').toLocaleLowerCase().replace(/^(el|la|to|the) /, '').replace(/[.!?¿¡'’]/g, '').replace(/\s+/g, ' ').trim();
