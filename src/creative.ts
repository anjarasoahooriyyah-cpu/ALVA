export const KINDS = ['Broderie', 'Couture', 'Dessin', 'Autre'];
export const STATUSES = { idea: 'Idée', doing: 'En cours', paused: 'En pause', done: 'Terminée' } as const;
export interface Creation { id: string; name: string; kind: string; description: string; status: keyof typeof STATUSES; materials: { id: string; text: string; ready: boolean }[]; steps: { id: string; text: string; done: boolean }[]; photo?: string }
export interface Inspiration { id: string; text: string; photo?: string }

export const advance = (c: Creation) => (c.steps.length ? Math.round((c.steps.filter((s) => s.done).length / c.steps.length) * 100) : c.status === 'done' ? 100 : 0);

export const TUTORIALS: { name: string; kind: string; materials: string; steps: string[] }[] = [
  { name: 'Point avant', kind: 'Broderie', materials: 'Tissu, tambour, fil à broder, aiguille', steps: ['Sors l’aiguille par l’envers au début de la ligne.', 'Pique un peu plus loin sur la ligne.', 'Ressors après un petit espace.', 'Continue avec des points et des espaces réguliers.'] },
  { name: 'Point arrière', kind: 'Broderie', materials: 'Tissu, tambour, fil à broder, aiguille', steps: ['Sors l’aiguille une longueur de point après le début de la ligne.', 'Reviens en arrière et pique au début.', 'Ressors deux longueurs plus loin.', 'Pique à la fin du point précédent : la ligne devient continue.'] },
  { name: 'Point de tige', kind: 'Broderie', materials: 'Tissu, tambour, fil à broder, aiguille', steps: ['Sors au début de la ligne et pique une longueur plus loin.', 'Ressors au milieu de ce point, toujours du même côté du fil.', 'Répète en gardant le fil du même côté. Idéal pour les tiges de fleurs.'] },
  { name: 'Point de chaînette', kind: 'Broderie', materials: 'Tissu, tambour, fil à broder, aiguille', steps: ['Sors l’aiguille sur la ligne.', 'Repique au même endroit sans tirer complètement : une boucle se forme.', 'Ressors un peu plus loin, à l’intérieur de la boucle, puis tire.', 'Recommence depuis l’intérieur du nouveau maillon.'] },
  { name: 'Point de nœud', kind: 'Broderie', materials: 'Tissu, tambour, fil à broder, aiguille', steps: ['Sors l’aiguille à l’endroit du nœud.', 'Enroule le fil deux fois autour de l’aiguille.', 'Repique tout près du point de sortie en gardant le fil tendu.', 'Tire doucement à travers les enroulements.'] },
  { name: 'Coudre un bouton', kind: 'Couture', materials: 'Bouton, fil solide, aiguille', steps: ['Fais un nœud et sors par l’envers à l’emplacement du bouton.', 'Passe plusieurs fois par les trous.', 'Enroule le fil sous le bouton pour laisser un petit espace.', 'Arrête le fil sur l’envers avec quelques petits points.'] },
  { name: 'Dessiner avec des formes simples', kind: 'Dessin', materials: 'Papier, crayon, gomme', steps: ['Observe le sujet et repère les grandes formes : cercles, rectangles, triangles.', 'Trace-les très légèrement.', 'Relie-les et ajuste les proportions.', 'Ajoute les détails, puis les ombres.'] },
];
