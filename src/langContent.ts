export const LANGS = { en: { label: 'Anglais', voice: 'en-GB' }, es: { label: 'Espagnol', voice: 'es-ES' }, ar: { label: 'Arabe', voice: 'ar-SA' } } as const;
export type Lang = keyof typeof LANGS;

// français, anglais, espagnol, arabe standard, translittération
const BASE: [string, string, string, string, string][] = [
  ['bonjour', 'hello', 'hola', 'مَرْحَبًا', 'marhaban'],
  ['merci', 'thank you', 'gracias', 'شُكْرًا', 'shukran'],
  ["s'il te plaît", 'please', 'por favor', 'مِنْ فَضْلِكَ', 'min fadlik'],
  ['oui', 'yes', 'sí', 'نَعَمْ', "na'am"],
  ['non', 'no', 'no', 'لَا', 'la'],
  ['au revoir', 'goodbye', 'adiós', 'مَعَ السَّلَامَة', "ma'a as-salama"],
  ['la maison', 'house', 'la casa', 'بَيْت', 'bayt'],
  ["l'école", 'school', 'la escuela', 'مَدْرَسَة', 'madrasa'],
  ['le livre', 'book', 'el libro', 'كِتَاب', 'kitab'],
  ["l'eau", 'water', 'el agua', 'مَاء', "ma'"],
  ['le pain', 'bread', 'el pan', 'خُبْز', 'khubz'],
  ["l'ami", 'friend', 'el amigo', 'صَدِيق', 'sadiq'],
  ['la famille', 'family', 'la familia', 'عَائِلَة', "'a'ila"],
  ['la mère', 'mother', 'la madre', 'أُمّ', 'umm'],
  ['le père', 'father', 'el padre', 'أَب', 'ab'],
  ["aujourd'hui", 'today', 'hoy', 'الْيَوْم', 'al-yawm'],
  ['demain', 'tomorrow', 'mañana', 'غَدًا', 'ghadan'],
  ['manger', 'to eat', 'comer', 'أَكَلَ', 'akala'],
  ['boire', 'to drink', 'beber', 'شَرِبَ', 'shariba'],
  ['lire', 'to read', 'leer', 'قَرَأَ', "qara'a"],
  ['écrire', 'to write', 'escribir', 'كَتَبَ', 'kataba'],
  ['grand', 'big', 'grande', 'كَبِير', 'kabir'],
  ['petit', 'small', 'pequeño', 'صَغِير', 'saghir'],
  ['beau', 'beautiful', 'bonito', 'جَمِيل', 'jamil'],
];

export interface Word { id: string; fr: string; word: string; latin: string }
export const baseWords = (lang: Lang): Word[] =>
  BASE.map(([fr, en, es, ar, latin], i) => ({ id: `b${i}`, fr, word: lang === 'en' ? en : lang === 'es' ? es : ar, latin: lang === 'ar' ? latin : '' }));

export const LESSONS: Record<Lang, { title: string; body: string[] }[]> = {
  en: [
    { title: 'Le verbe « to be »', body: ['I am, you are, he/she/it is, we are, you are, they are.', 'Négation : I am not, he is not (isn’t).', 'Question : Are you ready?'] },
    { title: 'Le présent simple', body: ['Habitudes et vérités : I read every day.', 'À la 3e personne du singulier, on ajoute -s : she reads.', 'Négation : he does not read. Question : Do you read?'] },
    { title: 'A, an, the', body: ['a devant un son de consonne : a book.', 'an devant un son de voyelle : an apple, an hour.', 'the pour une chose précise : the book on the table.'] },
  ],
  es: [
    { title: 'Ser et estar', body: ['ser : identité, caractéristiques. Soy estudiante.', 'estar : état ou lieu. Estoy en casa.', 'soy, eres, es, somos, sois, son · estoy, estás, está, estamos, estáis, están.'] },
    { title: 'Les articles', body: ['el (masculin), la (féminin), los, las.', 'un, una pour « un, une ».', 'Exception utile : el agua, mot féminin.'] },
    { title: 'Le présent des verbes en -ar', body: ['hablar : hablo, hablas, habla, hablamos, habláis, hablan.', 'Le sujet est souvent omis : Hablo francés.'] },
  ],
  ar: [
    { title: 'Les voyelles courtes', body: ['fatha َ se lit « a », kasra ِ se lit « i », damma ُ se lit « ou ».', 'sukun ْ : la consonne n’a pas de voyelle. shadda ّ : consonne doublée.', 'L’arabe s’écrit de droite à gauche.'] },
    { title: 'L’article « al »', body: ['الْ (al) se colle au mot : بَيْت (bayt, une maison), الْبَيْت (al-bayt, la maison).', 'Devant une lettre « solaire », le l ne se prononce pas : الشَّمْس (ash-shams, le soleil).'] },
    { title: 'Les pronoms', body: ['أَنَا (ana, moi), أَنْتَ (anta, toi au masculin), أَنْتِ (anti, toi au féminin).', 'هُوَ (huwa, il), هِيَ (hiya, elle).'] },
  ],
};

export const TEXTS: Record<Lang, { title: string; text: string; fr: string; question: string; choices: string[]; answer: number }[]> = {
  en: [
    { title: 'My morning', text: 'I get up at seven. I drink water and I eat bread. Then I take the bus to school.', fr: 'Je me lève à sept heures. Je bois de l’eau et je mange du pain. Puis je prends le bus pour l’école.', question: 'How does the person go to school?', choices: ['On foot', 'By bus', 'By car'], answer: 1 },
    { title: 'A good friend', text: 'Sara is my friend. She likes books. On Saturday we read in the park.', fr: 'Sara est mon amie. Elle aime les livres. Le samedi, nous lisons au parc.', question: 'What do they do on Saturday?', choices: ['They read', 'They cook', 'They swim'], answer: 0 },
    { title: 'My family', text: 'My family is small. My mother works in a hospital. My father cooks very well.', fr: 'Ma famille est petite. Ma mère travaille dans un hôpital. Mon père cuisine très bien.', question: 'Where does the mother work?', choices: ['In a school', 'In a shop', 'In a hospital'], answer: 2 },
  ],
  es: [
    { title: 'Mi mañana', text: 'Me levanto a las siete. Bebo agua y como pan. Después voy a la escuela en autobús.', fr: 'Je me lève à sept heures. Je bois de l’eau et je mange du pain. Ensuite je vais à l’école en bus.', question: '¿Cómo va a la escuela?', choices: ['A pie', 'En autobús', 'En coche'], answer: 1 },
    { title: 'Una amiga', text: 'Sara es mi amiga. Le gustan los libros. El sábado leemos en el parque.', fr: 'Sara est mon amie. Elle aime les livres. Le samedi, nous lisons au parc.', question: '¿Qué hacen el sábado?', choices: ['Leen', 'Cocinan', 'Nadan'], answer: 0 },
    { title: 'Mi familia', text: 'Mi familia es pequeña. Mi madre trabaja en un hospital. Mi padre cocina muy bien.', fr: 'Ma famille est petite. Ma mère travaille dans un hôpital. Mon père cuisine très bien.', question: '¿Dónde trabaja la madre?', choices: ['En una escuela', 'En una tienda', 'En un hospital'], answer: 2 },
  ],
  ar: [
    { title: 'بَيْتِي', text: 'هٰذَا بَيْتِي. الْبَيْتُ صَغِيرٌ وَجَمِيلٌ.', fr: 'Ceci est ma maison. La maison est petite et belle.', question: 'Comment est la maison ?', choices: ['Grande et ancienne', 'Petite et belle', 'Loin'], answer: 1 },
    { title: 'صَدِيقَتِي', text: 'سَارَة صَدِيقَتِي. هِيَ فِي الْمَدْرَسَةِ الْيَوْمَ.', fr: 'Sara est mon amie. Elle est à l’école aujourd’hui.', question: 'Où est Sara ?', choices: ['À l’école', 'À la maison', 'Au parc'], answer: 0 },
    { title: 'الْكِتَاب', text: 'عِنْدِي كِتَابٌ كَبِيرٌ. أَنَا أَقْرَأُ كُلَّ يَوْمٍ.', fr: 'J’ai un grand livre. Je lis chaque jour.', question: 'Que fait la personne chaque jour ?', choices: ['Elle écrit', 'Elle mange', 'Elle lit'], answer: 2 },
  ],
};
