export const WIDGETS = {
  journee: 'Ma journée', eau: 'Eau', tasbih: 'Tasbih', prieres: 'Prières', langues: 'Langues', signes: 'Langue des signes',
  afaire: 'À faire', habitudes: 'Habitudes du jour', projets: 'Projets en cours', journal: 'Mon journal', bienetre: 'Bien-être',
  sport: 'Mouvement', argent: 'Argent', creativite: 'Créativité', evolution: 'Mon évolution',
} as const;
export type Widget = keyof typeof WIDGETS;
export interface Layout { order: string[]; hidden: string[]; size: Record<string, 1 | 2> }
export const DEFAULT_LAYOUT: Layout = { order: [], hidden: [], size: {} };
// Ces deux widgets ont besoin de toute la largeur pour rester touchables.
export const FULL_ONLY: Widget[] = ['prieres', 'signes'];
const HALF: Widget[] = ['tasbih', 'bienetre', 'sport'];

/** Ordre affiché : celui choisi, puis les widgets ajoutés depuis. */
export function ordered(layout: Layout): Widget[] {
  const all = Object.keys(WIDGETS) as Widget[];
  const chosen = layout.order.filter((id): id is Widget => all.includes(id as Widget));
  return [...new Set([...chosen, ...all])];
}
export const width = (layout: Layout, id: Widget): 1 | 2 => (FULL_ONLY.includes(id) ? 2 : layout.size[id] ?? (HALF.includes(id) ? 1 : 2));
export function move(layout: Layout, id: Widget, by: -1 | 1): Layout {
  const list = ordered(layout), i = list.indexOf(id), j = i + by;
  if (j < 0 || j >= list.length) return layout;
  [list[i], list[j]] = [list[j], list[i]];
  return { ...layout, order: list };
}
