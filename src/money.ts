export interface Move { id: string; day: string; kind: 'recu' | 'depense'; cents: number; category: string; note: string }
export interface Saving { id: string; name: string; target: number; saved: number }
export interface Wish { id: string; name: string; cents: number; bought?: boolean }

export const CATEGORIES = ['Argent de poche', 'Travail', 'Cadeau', 'Transport', 'Nourriture', 'École', 'Vêtements', 'Loisirs', 'Autre'];
export const TIPS: [string, string][] = [
  ['Commencer un budget', 'Note ce que tu reçois et ce que tu dépenses pendant un mois. Ensuite seulement, fixe un budget réaliste.'],
  ['Besoin ou envie ?', 'Avant un achat, demande-toi si tu en as besoin. Pour une envie, attends quelques jours : souvent elle passe.'],
  ['Épargner d’abord', 'Quand tu reçois de l’argent, mets une petite part de côté tout de suite, même quelques euros.'],
  ['Garder une réserve', 'Une petite somme pour les imprévus évite d’avoir à emprunter.'],
  ['Les abonnements', 'Quelques euros par mois font une grosse somme sur un an. Vérifie ceux que tu n’utilises plus.'],
  ['Les arnaques', 'Méfie-toi des promesses d’argent rapide, des paiements demandés d’avance et des messages pressants. Ne donne jamais tes codes bancaires.'],
];
export const IDEAS = [
  'Créations brodées ou faites main',
  'Aide aux devoirs pour des plus jeunes',
  'Garde d’enfants',
  'Vente d’affaires que tu n’utilises plus',
  'Emploi étudiant pendant les vacances',
];

/** « 12,50 » → 1250. Renvoie null si ce n'est pas un montant positif. */
export function toCents(text: string): number | null {
  const t = text.replace(/[\s€]/g, '').replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  const cents = Math.round(Number(t) * 100);
  return cents > 0 && cents <= 1e10 ? cents : null;
}
export const euros = (cents: number) => (cents / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });

export function totals(moves: Move[], month = '') {
  let received = 0, spent = 0;
  const byCategory: Record<string, number> = {};
  for (const m of moves) {
    if (!m.day.startsWith(month)) continue;
    if (m.kind === 'recu') received += m.cents;
    else { spent += m.cents; byCategory[m.category] = (byCategory[m.category] ?? 0) + m.cents; }
  }
  return { received, spent, left: received - spent, byCategory };
}
