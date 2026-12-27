# ALVA
YOUR SPACE. YOUR EVOLUTION.

## Ce qui fonctionne (version 0.1)
- Journée de cours selon les semaines A/B, avec trajet et décompression
- Eau, tasbih (compteur simple), prières avec pause, langue des signes, devoirs
- Thème clair/sombre, couleurs, transparence
- Données enregistrées sur l'appareil, export et restauration, hors ligne, installable

- Compte par e-mail et synchronisation (Supabase, sans chiffrement de bout en bout)

- Horaires de prière (bibliothèque Adhan, calcul local) et fenêtre de Tahajjud
- Tasbih en 3D (Three.js), séquences, apparences, historique

- Notes, moyennes pondérées, objectifs, courbe et simulateur (import de bulletin pas encore fait)

- Habitudes, projets, minuteur de concentration (sans photos de projet ni rappels pour l'instant)

- Calendrier scolaire (jour, semaine, mois) et planning proposé à partir de règles, à accepter et modifiable

- Anglais, espagnol, arabe (contenu débutant court) : cartes espacées, quiz, écriture, écoute (voix de l'appareil), enregistrement, textes, leçons

- Coran (lecture, repères, notes, récitation en ligne), adhkar avec sources, bibliothèque (99 noms et compagnons sans contenu)

- Espace privé : suivi menstruel chiffré (AES-GCM, PBKDF2), guide et comparaison des quatre écoles (à vérifier). Pas de biométrie.

- Journal chiffré : une page par jour, photos (sur l'appareil seulement), citation, question, humeurs, décorations, calendrier, recherche, export.

- Bien-être : routines, sommeil, énergie, humeur, gratitude, affirmations, défis. Mouvement : programmes guidés, historique, régularité. Aucun objectif de poids ou de calories.

- Argent : reçu et dépenses, catégories, budget du mois, objectifs d'épargne, liste d'envies, conseils. Aucun lien avec une banque.

- Créativité : créations (matériel, étapes, progression, photo sur l'appareil), carnet d'inspiration, tutoriels de base.

- Mon évolution : bilans jour, semaine, mois, graphique, réussites, propositions à valider, commentaire hebdomadaire.

- Verre d'eau en 3D (Three.js) : niveau lié aux quantités, rotation, réfraction, glaçons, condensation, repère réglable, historique.

- Rappels : par catégorie et par jour, silence pendant les cours et la nuit. Pour les recevoir application fermée : lancer `supabase/rappels.sql`, déployer la fonction `supabase/rappels.ts` sous le nom `rappelss` (vérification JWT désactivée), puis activer l'option dans l'application.

- Personnalisation : thèmes, couleurs et codes HEX, thèmes enregistrés, widgets de l'Accueil (ordre, largeur, masquage, dispositions), icônes, animations désactivables.

## Contenus tiers
Coran : [quran-json](https://github.com/risan/quran-json), CC BY-SA 4.0. Hadiths : [hadith-api](https://github.com/fawazahmed0/hadith-api).

## Pas encore fait
Suppression du compte, autres langues d'interface, notifications, météo, verre d'eau 3D, et les autres modules du cahier des charges.

## Développement
`npm ci`, puis `npm run dev`, `npm test`, `npm run build`.
