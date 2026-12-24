export const PHRASES = {
  subhan: { ar: 'سُبْحَانَ ٱللَّٰهِ', latin: 'SubhanAllah', fr: 'Gloire à Allah' },
  hamd: { ar: 'ٱلْحَمْدُ لِلَّٰهِ', latin: 'Alhamdulillah', fr: 'Louange à Allah' },
  akbar: { ar: 'ٱللَّٰهُ أَكْبَرُ', latin: 'Allahu Akbar', fr: 'Allah est le Plus Grand' },
  tahlil: { ar: 'لَا إِلَٰهَ إِلَّا ٱللَّٰهُ', latin: 'La ilaha illa Allah', fr: "Nulle divinité digne d'adoration en dehors d'Allah" },
  istighfar: { ar: 'أَسْتَغْفِرُ ٱللَّٰهَ', latin: 'Astaghfirullah', fr: 'Je demande pardon à Allah' },
} as const;
export type PhraseId = keyof typeof PHRASES;
export interface Step { phrase: PhraseId; count: number }
export interface Sequence { id: string; name: string; steps: Step[] }

export const GUIDED: Sequence[] = [
  { id: 'trois33', name: 'Séquence courante 33 · 33 · 33', steps: [{ phrase: 'subhan', count: 33 }, { phrase: 'hamd', count: 33 }, { phrase: 'akbar', count: 33 }] },
  { id: 'istighfar', name: 'Istighfar ×100', steps: [{ phrase: 'istighfar', count: 100 }] },
  { id: 'tahlil', name: 'Tahlil ×100', steps: [{ phrase: 'tahlil', count: 100 }] },
];

export interface Run { seq: string; step: number; count: number; done: boolean }
export const startRun = (seq: string): Run => ({ seq, step: 0, count: 0, done: false });

/** Ajoute une répétition et passe à la formule suivante quand le compte est atteint. */
export function advance(run: Run, steps: Step[]): Run {
  if (run.done || !steps[run.step]) return run;
  const count = run.count + 1;
  if (count < steps[run.step].count) return { ...run, count };
  return run.step + 1 < steps.length ? { ...run, step: run.step + 1, count: 0 } : { ...run, count, done: true };
}
