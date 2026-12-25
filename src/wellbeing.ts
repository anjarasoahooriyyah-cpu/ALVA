export interface Routine { id: string; name: string; when: 'matin' | 'soir' | 'libre'; steps: { id: string; text: string }[] }
export interface Checkin { sleep?: number; energy?: string; mood?: string; gratitude?: string }
export interface Workout { id: string; day: string; name: string; minutes: number }

export const WHEN = { matin: 'Matin', soir: 'Soir', libre: 'À tout moment' } as const;
export const TEMPLATES: { name: string; when: Routine['when']; steps: string[] }[] = [
  { name: 'Routine du matin', when: 'matin', steps: ['Boire un verre d’eau', 'Me laver le visage', 'Préparer mes affaires'] },
  { name: 'Routine du soir', when: 'soir', steps: ['Ranger mes affaires', 'Poser le téléphone', 'Lire quelques pages'] },
  { name: 'Soin de la peau', when: 'soir', steps: ['Nettoyer', 'Hydrater'] },
  { name: 'Routine cheveux', when: 'libre', steps: ['Démêler', 'Hydrater', 'Protéger pour la nuit'] },
];
export const RELAX = [
  'Respire tranquillement : inspire 4 secondes, expire 6 secondes, pendant 2 minutes.',
  'Regarde par la fenêtre et nomme cinq choses que tu vois.',
  'Écoute une chanson calme en entier, sans rien faire d’autre.',
  'Étire doucement tes épaules et ta nuque.',
  'Prépare une boisson chaude et bois-la sans écran.',
];
export const AFFIRMATIONS = [
  'J’avance à mon rythme.',
  'Un petit pas compte.',
  'J’ai le droit de me reposer.',
  'Je peux apprendre ce que je ne sais pas encore.',
  'Je me parle avec gentillesse.',
  'Une journée difficile ne dit pas qui je suis.',
  'Je peux demander de l’aide.',
];
export const CHALLENGES = [
  'Sors prendre l’air quelques minutes.',
  'Range un petit coin de ta chambre.',
  'Envoie un message gentil à quelqu’un.',
  'Passe un moment sans écran avant de dormir.',
  'Note trois choses agréables de ta journée.',
  'Fais quelque chose juste pour le plaisir.',
  'Bois un verre d’eau en te levant.',
];
export const daily = <T,>(list: T[], day: string) => list[Math.floor(Date.parse(day) / 864e5) % list.length];

export interface Program { name: string; kind: 'Renforcement' | 'Étirements' | 'Mobilité'; level: 'doux' | 'moyen'; steps: [string, string, number][] }
export const PROGRAMS: Program[] = [
  { name: 'Réveil en douceur', kind: 'Mobilité', level: 'doux', steps: [
    ['Cercles d’épaules', 'Debout, fais de grands cercles lents avec les épaules, vers l’arrière puis vers l’avant.', 60],
    ['Rotations de hanches', 'Mains sur les hanches, dessine des cercles lents dans les deux sens.', 60],
    ['Chat et dos creux', 'À quatre pattes, arrondis le dos en expirant, puis creuse-le doucement en inspirant.', 60],
    ['Cercles de chevilles', 'En te tenant à un mur, fais tourner une cheville puis l’autre.', 60],
  ] },
  { name: 'Étirements du soir', kind: 'Étirements', level: 'doux', steps: [
    ['Nuque', 'Assise, penche lentement la tête d’un côté, puis de l’autre, sans tirer.', 60],
    ['Posture de l’enfant', 'À genoux, assieds-toi vers les talons et allonge les bras devant toi.', 90],
    ['Arrière des jambes', 'Assise, une jambe tendue, penche le buste vers l’avant sans forcer. Change de jambe.', 90],
    ['Torsion allongée', 'Allongée sur le dos, laisse tomber les genoux d’un côté, puis de l’autre.', 90],
  ] },
  { name: 'Corps entier sans matériel', kind: 'Renforcement', level: 'moyen', steps: [
    ['Marche sur place', 'Marche en balançant les bras pour t’échauffer.', 90],
    ['Squats', 'Pieds à largeur de hanches, recule les fesses comme pour t’asseoir, puis remonte.', 40],
    ['Repos', 'Respire tranquillement.', 30],
    ['Pompes au mur', 'Mains contre le mur, fléchis les coudes pour approcher la poitrine, puis repousse.', 40],
    ['Repos', 'Respire tranquillement.', 30],
    ['Pont', 'Allongée, pieds au sol, monte le bassin puis redescends lentement.', 40],
    ['Repos', 'Respire tranquillement.', 30],
    ['Gainage sur les genoux', 'En appui sur les avant-bras et les genoux, garde le dos droit et respire.', 30],
    ['Retour au calme', 'Étire les jambes et les bras, respire lentement.', 90],
  ] },
];
export const minutesOf = (p: Program) => Math.round(p.steps.reduce((n, s) => n + s[2], 0) / 60);

/** Une idée selon l'énergie et le temps disponible. */
export function suggest(energy: string, minutes: number) {
  const fits = PROGRAMS.filter((p) => minutesOf(p) <= minutes && (energy !== 'basse' || p.level === 'doux'));
  if (energy === 'haute') fits.sort((a, b) => Number(b.level === 'moyen') - Number(a.level === 'moyen'));
  return { programs: fits.map((p) => p.name), walk: energy === 'basse' ? Math.min(minutes, 10) : Math.min(minutes, 30) };
}
/** Défi de la semaine : avance d'un cran après chaque semaine qui atteint le cran précédent. */
export function challenge(days: string[], monday: (d: string) => string, today: string) {
  const weeks = new Map<string, Set<string>>();
  for (const d of days) { const w = monday(d); if (!weeks.has(w)) weeks.set(w, new Set()); weeks.get(w)!.add(d); }
  let target = 2;
  for (const w of [...weeks.keys()].sort()) if (w < monday(today) && weeks.get(w)!.size >= target) target = Math.min(5, target + 1);
  return { target, done: weeks.get(monday(today))?.size ?? 0 };
}
