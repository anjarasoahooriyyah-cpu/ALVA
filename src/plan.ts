import { addMinutes, dayKey, schoolDay } from './logic';
import { planned } from './habits';
import type { Data } from './store';

export type Energy = 'basse' | 'moyenne' | 'haute';
export interface Block { id: string; start: string; end: string; title: string; kind: 'devoir' | 'revision' | 'habitude' | 'pause' | 'fixe' | 'routine'; ref?: string; done: boolean }

export const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
export const duration = (b: { start: string; end: string }) => toMin(b.end) - toMin(b.start);
export const byStart = (a: Block, b: Block) => a.start.localeCompare(b.start);

/** Minutes de travail scolaire proposées : [jour de cours, jour sans cours]. */
const BUDGET: Record<Energy, [number, number]> = { basse: [30, 45], moyenne: [60, 90], haute: [90, 150] };
const PRIORITY = { haute: 0, normale: 1, basse: 2 };

/**
 * Propose les activités d'une journée, sans rien enregistrer.
 * `keep` : blocs à respecter (imprévus, choses faites) ; `from` : ne rien placer avant cette heure.
 */
export function propose(data: Data, date: Date, energy: Energy, keep: Block[] = [], from = '00:00') {
  const key = dayKey(date);
  const school = data.noClass[key] ? null : schoolDay(date, data.swapWeek);
  // Après les cours, rien avant la fin du temps de décompression.
  const open = Math.max(toMin(school ? school.restEnd : '10:00'), toMin(from));
  const close = toMin(school ? '21:00' : '21:30');
  const late = !!school && toMin(school.restEnd) >= toMin('19:00');
  const busy = keep.map((b) => [toMin(b.start), toMin(b.end)]);
  const blocks: Block[] = [];
  const skipped: string[] = [];

  function place(minutes: number, block: Pick<Block, 'title' | 'kind' | 'ref'>) {
    let start = open;
    for (const [a, b] of [...busy].sort((x, y) => x[0] - y[0])) if (start < b && start + minutes > a) start = b + 10;
    if (start + minutes > close) return false;
    busy.push([start, start + minutes]);
    blocks.push({ id: `${key}-${block.kind}-${block.ref ?? block.title}`, start: addMinutes('00:00', start), end: addMinutes('00:00', start + minutes), done: false, ...block });
    return true;
  }

  const handled = new Set(keep.map((b) => b.ref).filter(Boolean));
  let budget = BUDGET[energy][school ? 0 : 1];
  if (late) budget = Math.min(budget, 30);
  budget -= keep.filter((b) => b.kind === 'devoir' || b.kind === 'revision').reduce((a, b) => a + duration(b), 0);

  const soon = dayKey(new Date(date.getFullYear(), date.getMonth(), date.getDate() + 7));
  const work = [
    ...data.homework.filter((h) => !h.done).map((h) => ({ ref: h.id, title: `${h.subject} : ${h.title}`, kind: 'devoir' as const, due: h.due, rank: PRIORITY[h.priority ?? 'normale'], minutes: h.minutes || 30 })),
    ...data.events.filter((e) => e.type !== 'date' && e.date > key && e.date <= soon).map((e) => ({ ref: e.id, title: `Réviser : ${e.title}`, kind: 'revision' as const, due: e.date, rank: 1, minutes: 30 })),
  ].sort((a, b) => a.due.localeCompare(b.due) || a.rank - b.rank);

  for (const w of work) {
    if (handled.has(w.ref)) continue;
    const minutes = Math.min(w.minutes, 45, budget);
    if (minutes >= 15 && place(minutes, w)) budget -= minutes;
    else skipped.push(w.title);
  }

  let habits = late || energy === 'basse' ? 1 : 2;
  for (const h of data.habits) {
    if (habits && h.freq !== 'free' && planned(h, date) && !data.habitLog[key]?.includes(h.id) && !handled.has(h.id) && place(15, { title: h.name, kind: 'habitude', ref: h.id })) habits--;
  }
  if (!handled.has('soir')) place(20, { title: 'Temps calme du soir', kind: 'routine', ref: 'soir' });
  return { blocks: blocks.sort(byStart), skipped };
}
