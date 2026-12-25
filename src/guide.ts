export const AGREED: [string, string][] = [
  ['La prière et le jeûne', "Pendant les règles, on ne fait ni la prière ni le jeûne. Les jours de jeûne de Ramadan sont rattrapés, pas les prières (Aïcha : Mouslim 335 ; Boukhari 321)."],
  ['Le tawaf', 'Le tour autour de la Kaaba n’est pas accompli pendant les règles (Boukhari 305).'],
  ['Les rapports intimes', 'Ils sont interdits pendant les règles (Coran 2:222).'],
  ['Invocations et dhikr', 'Le dhikr et les invocations restent permis.'],
  ['La fin des règles', 'On accomplit le ghusl, puis on reprend la prière (Coran 2:222). Les signes connus sont la sécheresse ou un écoulement blanc (parole d’Aïcha rapportée par Boukhari).'],
];

export const SCHOOLS = ['Hanafite', 'Malikite', 'Chaféite', 'Hanbalite'] as const;
export const COMPARE: { question: string; answers: [string, string, string, string] }[] = [
  { question: 'Durée minimale des règles', answers: ['3 jours et 3 nuits', 'Pas de minimum fixé pour les actes d’adoration', 'Un jour et une nuit', 'Un jour et une nuit'] },
  { question: 'Durée maximale', answers: ['10 jours', '15 jours', '15 jours', '15 jours'] },
  { question: 'Pureté minimale entre deux périodes de règles', answers: ['15 jours', '15 jours', '15 jours', '13 jours'] },
  { question: 'Réciter le Coran pendant les règles', answers: ['Non, sauf formules dites comme invocation ou dhikr', 'Oui, de mémoire, sans toucher le mushaf (avec des précisions à la fin des règles)', 'Non, sauf formules dites comme invocation ou dhikr', 'Non, sauf formules dites comme invocation ou dhikr'] },
  { question: 'Pure pendant le temps d’Asr ou d’Isha', answers: ['Seule la prière de ce temps est due', 'Aussi Dhuhr (ou Maghrib), s’il reste assez de temps', 'Aussi Dhuhr (ou Maghrib)', 'Aussi Dhuhr (ou Maghrib)'] },
  { question: 'Obligations du ghusl', answers: ['Rincer la bouche, rincer le nez, laver tout le corps', 'Intention, laver tout le corps en frottant, sans longue interruption, faire passer l’eau dans les cheveux', 'Intention et faire parvenir l’eau à tout le corps', 'Intention, mention du nom d’Allah, tout le corps, bouche et nez compris'] },
];
export const BOOKS = ['al-Hidaya (al-Marghinani)', 'Mukhtasar Khalil', 'al-Majmu‘ (an-Nawawi)', 'al-Mughni (Ibn Qudama)'];

export const GHUSL = [
  'Avoir l’intention de se purifier.',
  'Dire « Bismillah ».',
  'Se laver les mains, puis les parties intimes.',
  'Faire les ablutions comme pour la prière.',
  'Verser de l’eau sur la tête jusqu’à la racine des cheveux, trois fois.',
  'Laver tout le corps, en commençant par le côté droit, puis le gauche.',
  'Vérifier que l’eau a atteint partout : plis, nombril, derrière les oreilles.',
];

export const FAQ: [string, string][] = [
  ['Le sang s’arrête puis revient : que faire ?', 'Les écoles ne jugent pas ce cas de la même façon, et cela dépend des durées. Demande à une personne qualifiée.'],
  ['Des écoulements bruns ou jaunes comptent-ils ?', 'Cela dépend du moment où ils apparaissent et de l’école suivie. Demande à une personne qualifiée.'],
  ['Le saignement dépasse la durée maximale', 'Au-delà, les juristes parlent d’istihada, avec des règles différentes. Demande à une personne qualifiée, et consulte aussi un médecin.'],
];
