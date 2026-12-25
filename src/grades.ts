export interface Grade { id: string; subject: string; value: number; max: number; coef: number; date: string; comment: string }
export interface Subject { id: string; coef: number; goal: number | null }

export const subjectId = (name: string) => name.trim().replace(/\s+/g, ' ').toLocaleLowerCase('fr');
export const on20 = (g: Grade) => (g.value / g.max) * 20;

export function subjectStats(grades: Grade[], subjects: Subject[]) {
  const map = new Map<string, { id: string; name: string; points: number; weight: number }>();
  for (const g of grades) {
    const id = subjectId(g.subject);
    const s = map.get(id) ?? { id, name: g.subject.trim(), points: 0, weight: 0 };
    s.points += on20(g) * g.coef; s.weight += g.coef;
    map.set(id, s);
  }
  return [...map.values()].map((s) => {
    const set = subjects.find((x) => x.id === s.id);
    return { ...s, average: s.points / s.weight, coef: set?.coef ?? 1, goal: set?.goal ?? null };
  }).sort((a, b) => a.name.localeCompare(b.name, 'fr'));
}
export type Stats = ReturnType<typeof subjectStats>;

export function general(stats: Stats): number | null {
  const coef = stats.reduce((a, s) => a + s.coef, 0);
  return coef ? stats.reduce((a, s) => a + s.average * s.coef, 0) / coef : null;
}

/** Moyenne générale après chaque date de note. */
export function history(grades: Grade[], subjects: Subject[]) {
  return [...new Set(grades.map((g) => g.date))].sort()
    .map((date) => ({ date, average: general(subjectStats(grades.filter((g) => g.date <= date), subjects))! }));
}

/** Note sur 20 à obtenir à la prochaine évaluation de `coef` pour que la matière atteigne `target`. */
export const needed = (s: { points: number; weight: number }, target: number, coef: number) => (target * (s.weight + coef) - s.points) / coef;

/** Moyenne que la matière doit atteindre pour que la générale atteigne `target` (les autres inchangées). */
export function subjectTarget(stats: Stats, id: string, target: number): number {
  const s = stats.find((x) => x.id === id)!;
  const total = stats.reduce((a, x) => a + x.coef, 0);
  const others = stats.reduce((a, x) => (x.id === id ? a : a + x.average * x.coef), 0);
  return (target * total - others) / s.coef;
}

/** Points de moyenne générale gagnés si la prochaine note (coef 1) dépasse de 1 point la moyenne de la matière. */
export function impact(stats: Stats) {
  const total = stats.reduce((a, s) => a + s.coef, 0);
  return stats.map((s) => ({ name: s.name, effect: (s.coef / total) * (1 / (s.weight + 1)) })).sort((a, b) => b.effect - a.effect);
}

/**
 * Combien de notes `value` (coefficient `coef`) pour atteindre `target`.
 * Seules des notes au-dessus de l'objectif peuvent y mener : d'autres valeurs ne sont pas proposées.
 */
export function plans(s: { points: number; weight: number }, target: number, coef: number) {
  const missing = target * s.weight - s.points;
  if (missing <= 1e-9) return [];
  const values = [20, Math.ceil((target + 20) / 2), Math.floor(target) + 2, Math.floor(target) + 1];
  return [...new Set(values)].filter((v) => v > target && v <= 20).sort((a, b) => b - a)
    .map((value) => ({ value, count: Math.ceil(missing / (coef * (value - target)) - 1e-9) }));
}
