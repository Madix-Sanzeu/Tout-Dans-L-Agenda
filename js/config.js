/* =====================================================================
   config.js — LES RÉGLAGES DE L'APPLICATION
   ---------------------------------------------------------------------
   C'est LE fichier à modifier en priorité. Tout ce qui est "réglable"
   (étiquettes, poids du calcul de priorité, moments de vie par défaut,
   lien de don) est rassemblé ici pour ne pas avoir à fouiller le code.

   Rappel JavaScript :
   - `const` déclare une valeur qui ne sera pas réassignée.
   - { clé: valeur } est un "objet" (comme un dictionnaire).
   - [ a, b, c ] est un "tableau" (une liste).
   - Tout ce qui est entre /* et *\/ ou après // est un commentaire.
   ===================================================================== */

// On crée un seul "espace de noms" global appelé TDA.
// Tous nos fichiers rangent leurs fonctions dedans : TDA.config,
// TDA.stockage, TDA.priorite... Ça évite que les noms se mélangent.
window.TDA = window.TDA || {};

TDA.config = {

  /* ---------- Le nom de l'appli ----------
     Utilisé dans les textes fabriqués par le JavaScript (notifications,
     sauvegardes…). Pour CHANGER DE NOM, voir la recette dans GUIDE.md :
     il faut aussi modifier quelques fichiers HTML et
     capacitor.config.json (appli Android). */
  NOM: 'Tout Dans l\'Agenda',

  /* ---------- Le numéro de version ----------
     VERSION : à AUGMENTER à chaque modification de l'appli (affiché en bas
     de l'écran, ex. « Version 1.27 · tda-v33 »).
     VERSION_APK : laissé vide ici ; GitHub y écrit lui-même le numéro de
     l'APK (« 1.27 ») au moment de la fabrication (voir android.yml). */
  VERSION: 'tda-v58',
  VERSION_APK: '',

  /* ---------- Page « 🛠 Développement » des réglages (tests) ----------
     true  : la tuile « Développement » est visible dans ⚙️ (diagnostic des
             rappels, données d'essai, infos techniques).
     false : elle est cachée (version publique). Pour la retirer
             complètement du code : voir DEPLOIEMENT.md. */
  DEVELOPPEMENT: true,

  /* ---------- Les étiquettes de priorité ----------
     Une tâche peut en avoir plusieurs à la fois (elles se cumulent).
     - id      : nom technique (sans accent ni espace), ne pas le changer
                 une fois que des tâches l'utilisent.
     - nom     : ce qui s'affiche à l'écran.
     - emoji   : petit repère visuel.
     - couleur : code couleur hexadécimal. */
  ETIQUETTES: [
    { id: 'urgent',    nom: 'Urgent',    emoji: '🔥', couleur: '#d6336c' },
    { id: 'important', nom: 'Important', emoji: '⭐', couleur: '#7048e8' },
    { id: 'agreable',  nom: 'Agréable',  emoji: '🌿', couleur: '#2b8a3e' }
  ],

  /* ---------- L'étiquette "Nouveau" (AUTOMATIQUE) ----------
     On ne la coche pas : toute tâche créée depuis moins de
     NOUVEAU_DUREE_HEURES est considérée comme nouvelle. */
  NOUVEAU: { id: 'nouveau', nom: 'Nouveau', emoji: '✨', couleur: '#1c7ed6' },
  NOUVEAU_DUREE_HEURES: 48,

  /* ---------- Le rappel : FACULTATIF (décision du 29/11) ----------
     Champ vide pour une nouvelle tâche ; les boutons « Dans 15 min »,
     « Dans 1 h »… du formulaire le remplissent en un geste. */

  /* ---------- Les tâches récurrentes (anniversaires, médicaments…) ----------
     Voir js/recurrence.js pour le calcul des dates. */
  RECURRENCE: {
    // Une tâche récurrente n'apparaît dans la liste qu'à l'approche de son
    // rappel (ici 1 h avant, demande de Learnhavior). Le reste du temps,
    // elle attend dans la zone repliable « Récurrentes à venir ».
    AFFICHER_AVANT_MINUTES: 60,
    // Pour que les rappels arrivent même si l'appli n'est pas rouverte,
    // on programme à l'avance sur le téléphone les prochaines dates :
    A_L_AVANCE_NOMBRE: 14,   // au plus 14 dates par tâche...
    A_L_AVANCE_JOURS: 31,    // ...dans les 31 prochains jours
    INTERVALLE_MAX: 99,      // « Tous les N jours / semaines… » : N au plus 99
    // Garde-fou : en cherchant la prochaine date, on s'arrête après 1 000
    // essais, pour que l'appli ne puisse jamais rester bloquée.
    ESSAIS_MAX: 1000
  },

  /* ---------- L'assistant « Rappel récurrent » (voir js/modeles.js) ----------
     Les heures proposées d'office ; la personne peut toujours les changer. */
  ASSISTANT: {
    HEURE_PAR_DEFAUT: '09:00',
    HEURE_ANNIVERSAIRE: '09:00',
    // Médicament : heures proposées selon le nombre de prises par jour
    HEURES_PRISES: {
      1: ['08:00'],
      2: ['08:00', '20:00'],
      3: ['08:00', '13:00', '20:00'],
      4: ['08:00', '12:00', '16:00', '20:00'],
      5: ['07:00', '10:00', '13:00', '16:00', '20:00'],
      6: ['07:00', '10:00', '13:00', '16:00', '19:00', '22:00']
    }
  },

  /* ---------- La matrice d'Eisenhower ----------
     Source : le-tdah-au-quotidien.com (« Comment prioriser ses tâches
     avec un TDAH »). Chaque tâche tombe dans une des 4 cases. Les points
     d'une case sont assez grands pour qu'elle passe TOUJOURS devant la
     case suivante. Attention à l'ordre voulu par l'article : la case 2
     (important, pas urgent) passe AVANT la case 3 (urgent seulement). */
  QUADRANTS: {
    1: { points: 400, emoji: '①', nom: 'Urgent et important', conseil: 'À faire maintenant.', couleur: '#c92a2a' },
    2: { points: 300, emoji: '②', nom: 'Important', conseil: 'À faire avant les urgences simples.', couleur: '#7048e8' },
    3: { points: 200, emoji: '③', nom: 'Urgent', conseil: 'Déléguer si possible, sinon programmer.', couleur: '#d6336c' },
    4: { points: 100, emoji: '④', nom: 'Ni urgent ni important', conseil: 'À éliminer, ou à reporter.', couleur: '#868e96' }
  },

  /* ---------- Quand une tâche devient-elle urgente toute seule ? ----------
     L'article : « urgente » = échéance proche OU demande beaucoup de temps. */
  REGLES: {
    urgentSiEcheanceSousJours: 3,  // échéance dans moins de 3 jours → urgente
    grosseTacheMinutes: 120,       // une tâche de 2 h ou plus...
    grosseTacheEcheanceJours: 7    // ...à rendre dans moins de 7 jours → urgente
  },

  // L'article conseille d'ajouter un tiers à la durée estimée (1/3 ≈ 0,33).
  MARGE_DUREE: 1 / 3,

  /* ---------- Les points DANS une même case ----------
     Ils ne changent jamais de case une tâche : ils départagent.
     👉 C'est ici qu'on ajuste le comportement avec Learnhavior (les psychologues). */
  POIDS: {
    echeanceDepassee: 50,  // l'échéance est déjà passée
    echeance24h: 40,       // échéance dans moins de 24 h
    echeance3j: 30,        // échéance dans moins de 3 jours
    echeance7j: 20,        // échéance cette semaine
    echeance30j: 10,       // échéance ce mois-ci

    // Départage conseillé par l'article : la plus facile, ou celle dont on a envie
    agreable: 8,           // étiquette Agréable
    tacheCourte: 8,        // durée estimée ≤ 15 min
    nouveau: 3,            // automatique (petit : la nouveauté attire déjà trop l'attention TDAH)
    parJourDAttente: 1,    // +1 point par jour d'ancienneté...
    attenteMax: 5          // ...plafonné à 5
  },

  /* ---------- Les paliers d'échéance ----------
     Du plus proche au plus lointain : la tâche reçoit les points du PREMIER
     palier où elle entre (échéance dans moins de "jours" jours).
     - poids : le nom du nombre de points dans POIDS, juste au-dessus.
     - texte : la raison affichée à la personne.
     Une seule liste pour deux usages : le score (priorite.js) et les moments
     où la notification « tâche du moment » doit être recalculée (programme.js). */
  PALIERS_ECHEANCE: [
    { jours: 1,  poids: 'echeance24h', texte: '⏰ Échéance < 24 h' },
    { jours: 3,  poids: 'echeance3j',  texte: '⏰ Échéance < 3 j' },
    { jours: 7,  poids: 'echeance7j',  texte: '⏰ Cette semaine' },
    { jours: 30, poids: 'echeance30j', texte: '⏰ Ce mois-ci' }
  ],

  // Repères d'échéance proposés en un clic (« règle simple » de l'article).
  HORIZONS: [
    { id: 'aujourdhui', nom: "Aujourd'hui" },
    { id: 'semaine', nom: 'Cette semaine' },
    { id: 'semaineProchaine', nom: 'Semaine prochaine' },
    { id: 'mois', nom: 'Ce mois-ci' },
    { id: 'plusTard', nom: 'Plus tard' }
  ],
  // L'heure donnée à l'échéance choisie par ces repères (20 = 20 h, « ce soir »).
  HORIZON_HEURE: 20,

  /* ---------- Les moments de vie par défaut ----------
     Utilisés seulement au tout premier lancement ; ensuite l'utilisateur
     les modifie dans l'écran "Réglages".
     - jours : 0 = dimanche, 1 = lundi, ... 6 = samedi
     - debut / fin : heures au format "HH:MM" */
  MOMENTS_PAR_DEFAUT: [
    {
      id: 'travail', nom: 'Travail', emoji: '💼', couleur: '#1971c2',
      plages: [{ jours: [1, 2, 3, 4, 5], debut: '09:00', fin: '18:00' }]
    },
    {
      id: 'perso', nom: 'Perso', emoji: '🏡', couleur: '#9c36b5',
      plages: [
        { jours: [1, 2, 3, 4, 5], debut: '18:00', fin: '22:00' },
        { jours: [0, 6], debut: '09:00', fin: '22:00' }
      ]
    }
  ],

  // Dans l'écran Réglages : la plage proposée par « + Ajouter une plage »,
  // et celle d'un « Nouveau moment » avec ses couleurs (prises tour à tour).
  NOUVELLE_PLAGE: { jours: [1, 2, 3, 4, 5], debut: '09:00', fin: '17:00' },
  NOUVEAU_MOMENT: {
    plage: { jours: [6, 0], debut: '10:00', fin: '12:00' },
    couleurs: ['#0c8599', '#9c36b5', '#3b5bdb', '#5c940d', '#c2255c']
  },

  // Le moment spécial "N'importe quand" : ses tâches sont toujours visibles.
  MOMENT_PARTOUT: { id: 'partout', nom: "N'importe quand", emoji: '🕒', couleur: '#868e96' },

  // Rappels AUTOMATIQUES (en minutes), toujours mis, sans rien choisir :
  // « Dans 1 h : … » puis « Dans 15 min : … » avant l'ÉCHÉANCE de la tâche
  // (ou avant son rappel si elle n'a pas d'échéance). Le rappel choisi dans
  // le formulaire, lui, est facultatif et s'ajoute à ceux-ci.
  PRE_RAPPELS_MINUTES: [60, 15],
  // Et une notification « ⏰ C'est l'heure ! » À L'HEURE de l'échéance
  // (demande de Max, 01/12). false = seulement les rappels « avant ».
  RAPPEL_A_L_ECHEANCE: true,

  // "Pas maintenant" : les choix proposés pour repousser une tâche
  // (en minutes ; 1440 = 24 h). Le rappel est reprogrammé à la fin du report.
  // 15 et 30 min ajoutés à la demande de Max (03/12) : 6 boutons, 3 lignes de 2.
  REPORTS_MINUTES: [15, 30, 60, 180, 360, 1440],

  /* ---------- « On l'adapte ? » (voir js/adaptation.js) ----------
     Une tâche reportée plusieurs fois (« Pas maintenant ») n'est pas un
     échec : c'est souvent le signe qu'elle est mal taillée. Au bout de
     SEUIL_REPORTS reports, l'appli propose de l'adapter (demande de Max,
     03/12). Jamais de compteur visible ni de reproche ; au plus une fois
     tous les REPROPOSER_APRES_JOURS jours pour une même tâche.
     Chaque blocage mène à une adaptation (« type ») :
     - etape     : une toute petite première étape, ajoutée en tête
                   (découpage, TCC du TDAH adulte) ;
     - manque    : une étape « Obtenir : … » en tête ;
     - agreable  : l'associer à quelque chose d'agréable ;
     - si-alors  : un plan « Si…, alors… » (intentions de mise en œuvre,
                   Gollwitzer : mieux étudiées chez l'enfant TDAH) ;
     - aide      : la faire avec quelqu'un (onglet 🤝 « Ensemble ») ;
     - supprimer : elle n'est plus utile (on peut annuler).
     👉 Seuil, textes et ordre à valider avec Learnhavior. */
  ADAPTATION: {
    SEUIL_REPORTS: 3,
    REPROPOSER_APRES_JOURS: 7,
    BLOCAGES: [
      { id: 'grosse', emoji: '🐘', nom: 'Elle est trop grosse', type: 'etape',
        question: 'Quelle toute petite première étape (2 à 5 min) ?', exemple: 'ex. sortir le dossier du tiroir' },
      { id: 'floue', emoji: '🌫️', nom: 'Je ne sais pas par où commencer', type: 'etape',
        question: 'Quelle est la toute première action visible ?', exemple: 'ex. ouvrir le mail de la banque' },
      { id: 'desagreable', emoji: '😖', nom: 'Elle est désagréable', type: 'agreable',
        question: 'Avec quoi d\'agréable la faire ?', exemple: 'ex. avec ma playlist préférée' },
      { id: 'moment', emoji: '🕰️', nom: 'Ce n\'est jamais le bon moment', type: 'si-alors',
        question: 'Un plan « Si…, alors… » : à quel moment précis, et pour faire quoi ?',
        exemple: 'ex. je finis mon café du matin', exempleAlors: 'ex. j\'ouvre le dossier' },
      { id: 'manque', emoji: '🧩', nom: 'Il me manque quelque chose', type: 'manque',
        question: 'Qu\'est-ce qui te manque ?', exemple: 'ex. le numéro de dossier' },
      { id: 'aide', emoji: '🤝', nom: 'Je préfère la faire avec quelqu\'un', type: 'aide',
        question: 'Avec qui ? (facultatif, ça reste sur ton téléphone)', exemple: 'ex. Léa' },
      { id: 'inutile', emoji: '🍃', nom: 'Elle n\'est plus utile', type: 'supprimer' }
    ],
    // Le rappel hebdomadaire de l'onglet 🤝 « Ensemble » (réglable
    // dans ⚙️ → 🔔). Il ne sonne que s'il y a des tâches dans l'onglet.
    // jour : 0 = dimanche … 6 = samedi.
    RAPPEL_AIDE: { ACTIF: true, JOUR: 6, HEURE: '10:00', SEMAINES_A_L_AVANCE: 4 },
    // Texte DISCRET (écran verrouillé) : jamais le titre des tâches.
    NOTIF_AIDE_TITRE: '🤝 Ensemble',
    // Le message proposé pour prévenir la personne (menu Partager)
    MESSAGE_AIDE: 'Coucou{avec} ! Est-ce que tu pourrais m\'aider pour « {titre} » ? On se cale un moment ensemble ?'
  },

  /* La notification FIXE « tâche du moment / en cours » (appli Android) :
     elle reste en haut des notifications (on ne peut pas la balayer) et
     montre la tâche en cours (bouton « ▶️ Je commence »), sinon la
     première tâche de la liste. Boutons : Je commence / C'est fait.
     Activée par défaut, désactivable dans ⚙️ ; le titre de la tâche y est
     visible par défaut, masquable dans ⚙️ avec la même case que le widget
     (textes « …_MASQUE »). */
  EN_COURS: {
    // 1ʳᵉ ligne de la notification ; le NOM de la tâche va sur la 2ᵉ ligne
    // (choix de Max, 12/12 : écriture plus fine, donc plus de lettres
    // visibles repliée ; dépliée, le nom s'affiche en entier).
    TITRE_EN_COURS: '▶️ En cours : continue 💪',
    TITRE_DU_MOMENT: '🎯 C\'est la tâche du moment',
    TITRE_EN_COURS_MASQUE: '▶️ Une tâche en cours',
    TITRE_DU_MOMENT_MASQUE: '🎯 Une tâche t\'attend',
    // 2ᵉ ligne quand les noms sont masqués (⚙️)
    TEXTE_EN_COURS: 'En cours : tu y es, continue 💪',
    TEXTE_DU_MOMENT: 'C\'est la tâche du moment',
    BOUTON_COMMENCER: '▶️ Je commence',
    BOUTON_FAIT: '✅ C\'est fait',
    // Notification balayée : sur Android 14 et plus, on ne peut plus
    // l'empêcher. Elle REVIENT, après le délai choisi dans ⚙️ :
    // secondes = 0 → tout de suite ; -1 → seulement à la prochaine tâche
    // (quand la tâche du moment change, ou qu'un nouveau rappel arrive).
    RETOUR_APRES_BALAYAGE: [
      { id: 'tout-de-suite', nom: 'Tout de suite', secondes: 0 },
      { id: '10s', nom: 'Après 10 secondes', secondes: 10 },
      { id: '30s', nom: 'Après 30 secondes', secondes: 30 },
      { id: 'prochaine', nom: 'À la prochaine tâche', secondes: -1 }
    ],
    RETOUR_PAR_DEFAUT: '10s',
    // UNE SEULE NOTIFICATION (demande de Max, 09/12) : un rappel (« Dans
    // 15 min », « C'est l'heure ! »…) ne s'ajoute plus à côté ; il prend la
    // place de la tâche du moment, sonne une fois, puis la tâche du moment
    // REVIENT en silence après ce délai (ou dès qu'on appuie sur un bouton,
    // ou qu'on la balaie). secondes = -1 → seulement après un bouton ou un
    // balayage. Choix proposé seulement dans ⚙️ → 🛠 Développement.
    RETOUR_APRES_RAPPEL: [
      { id: '1min', nom: 'Après 1 minute', secondes: 60 },
      { id: '5min', nom: 'Après 5 minutes', secondes: 300 },
      { id: 'bouton', nom: 'Seulement après un bouton (ou un balayage)', secondes: -1 }
    ],
    RETOUR_RAPPEL_PAR_DEFAUT: '1min',
    // Plusieurs rappels à la même minute : ajouté au texte du premier
    AUTRES_RAPPELS: n => ' · + ' + n + ' autre' + (n > 1 ? 's' : '') + ' rappel' + (n > 1 ? 's' : '')
  },

  /* ---------- Le programme de la tâche du moment (voir js/programme.js) ----------
     L'appli calcule d'avance, pour les prochaines heures, quelle tâche sera
     « du moment » à chaque instant : la notification et le widget restent
     à jour même appli fermée. Recalculé à chaque ouverture de l'appli. */
  PROGRAMME: {
    HEURES: 48,        // on prévoit les 48 prochaines heures
    VACANCES_JOURS: 62, // ... et le début / la fin des vacances des 62 prochains jours
    MAX_ETAPES: 300,   // au plus 300 changements (Android garde tout en mémoire)
    MAX_RAPPELS: 400   // au plus 400 rappels à l'avance (comme l'ancienne limite d'Android)
  },

  /* ---------- Les périodes de vacances (voir js/vacances.js) ----------
     Pendant une période, seules les tâches ⭐ Important sont gardées ; les
     autres sont en pause (ni affichées, ni rappelées, jamais supprimées). */
  VACANCES: {
    // Une récurrente en pause qui revient au moins tous les N jours passe
    // directement à sa prochaine date (pas de retard au retour) ; une plus
    // rare (chaque mois, chaque année) attend le retour dans la liste.
    SAUTER_SI_REVIENT_SOUS_JOURS: 7,
    MOMENTS_COUPES_PAR_DEFAUT: ['travail'],
    COULEUR: '#0c8599',        // bandeau et jours de vacances dans l'agenda
    // La carte « À voir avant de partir » s'affiche N jours avant le départ.
    DEPART_PROPOSE_JOURS: 3,
    // Au retour, l'appli propose de replacer ce qui a attendu : pendant
    // N jours, sur les 7 prochains jours, 2 tâches par jour au plus.
    // 👉 Le nombre par jour est à valider avec Learnhavior.
    RETOUR_PROPOSE_JOURS: 7,
    REPRISE_SUR_JOURS: 7,
    REPRISE_PAR_JOUR: 2
  },

  /* ---------- Le verrouillage (appli Android) ----------
     Option des réglages : un code propre à l'appli (et l'empreinte en raccourci) pour
     ouvrir l'appli. On reverrouille quand on revient dans l'appli après
     au moins VERROU_APRES_MINUTES d'absence (pas à chaque partage). */
  VERROU_APRES_MINUTES: 1,

  // Toutes les combien de millisecondes on vérifie les rappels (30 000 = 30 s).
  INTERVALLE_RAPPELS_MS: 30000,

  // La notification de test (⚙️ → 🛠 Développement) arrive après ce délai.
  // Si tu le changes, corrige aussi la phrase sous le bouton dans index.html.
  TEST_NOTIFICATION_SECONDES: 10,

  // Combien de temps le petit bandeau de message reste affiché (5 000 = 5 s).
  BANDEAU_DUREE_MS: 5000,

  // Au-delà de cette durée (en minutes), le formulaire conseille de
  // découper la tâche en étapes (« Plus d'une heure : pense à découper… »).
  DECOUPER_DES_MINUTES: 60,

  /* ---------- La sauvegarde ----------
     Les tâches ne sont que sur le téléphone : si l'appli est désinstallée ou si
     on change de téléphone, seul un fichier de sauvegarde permet de les
     retrouver. Au-delà de ce nombre de jours sans sauvegarde, l'appli le
     propose gentiment (au plus une fois par jour). */
  SAUVEGARDE_RAPPEL_JOURS: 14,
  // Délai avant de la proposer au démarrage (3 000 = 3 s : pour ne pas tout montrer d'un coup).
  PROPOSER_SAUVEGARDE_APRES_MS: 3000,

  // Où les testeurs donnent leur avis (ici : une "issue" sur GitHub).
  LIEN_AVIS: 'https://github.com/Madix-Sanzeu/Tout-Dans-L-Agenda/issues/new',

  /* ---------- Le lien de don ----------
     Laisser vide ('') pour cacher le bouton.
     Exemple : 'https://liberapay.com/ton-pseudo/donate' */
  LIEN_DON: '',

  /* ---------- L'onglet Agenda (voir js/agenda.js) ---------- */
  AGENDA: {
    WIDGET_PRIORITES: 4,     // la carte « 🎯 À faire » du widget : les 4 premières tâches, dans l'ordre de priorité de l'appli
    WIDGET_JOURS: 3,         // le widget montre les 3 prochains jours (aujourd'hui compris), un jour par colonne
    WIDGET_MAX_PAR_JOUR: 10, // tâches envoyées par jour (le widget en montre 3, puis « + N autres »)
    WIDGET_TITRE_MAX: 60     // longueur maximale d'un titre envoyé au widget (en caractères)
  },

  /* ---------- Le suivi du cycle (OPTION, voir js/cycle.js) ----------
     Désactivé par défaut. Une ESTIMATION, jamais une méthode de
     contraception ni un suivi de fertilité.
     Les 4 phases sont estimées à partir des dates de règles confirmées :
     - menstruelle : les jours de règles ;
     - ovulatoire  : 3 jours autour du 14e jour AVANT les règles suivantes ;
     - folliculaire : entre les deux ;
     - lutéale     : de l'ovulation aux règles suivantes.
     👉 Les textes et les délais se règlent ici, avec Learnhavior. */
  CYCLE: {
    DUREE_CYCLE_PAR_DEFAUT: 28,   // jours (si la personne ne sait pas)
    DUREE_REGLES_PAR_DEFAUT: 5,   // jours
    CYCLES_POUR_MOYENNE: 6,       // moyenne sur les 6 derniers cycles connus
    CYCLE_MIN: 15, CYCLE_MAX: 60, // un écart hors de ces bornes (oubli de saisie…) est ignoré dans la moyenne
    REGLES_MIN: 1, REGLES_MAX: 15,// durée des règles acceptée (jours)
    HEURE_QUESTION: '09:00',      // heure de la notification « Petit point du jour »
    NOTIF_JOURS: 14,              // notifications « Petit point du jour » programmées à l'avance (une par jour)
    ESTIMER_MOIS: 12,             // le calendrier montre l'estimation sur 12 mois au plus
    // Notification DISCRÈTE (écran verrouillé) : jamais « règles » en clair.
    NOTIF_TITRE: 'Petit point du jour 🌿',
    NOTIF_TEXTE: 'Une petite question t\'attend dans l\'appli.',
    PHASES: {
      menstruelle:  { nom: 'Phase menstruelle',  emoji: '🌑', couleur: '#c2255c', description: 'Les jours de règles.' },
      folliculaire: { nom: 'Phase folliculaire', emoji: '🌒', couleur: '#2f9e44', description: 'Après les règles : l\'énergie remonte souvent.' },
      ovulatoire:   { nom: 'Phase ovulatoire',   emoji: '🌕', couleur: '#7048e8', description: 'Autour de l\'ovulation, quelques jours au milieu du cycle.' },
      luteale:      { nom: 'Phase lutéale',      emoji: '🌘', couleur: '#1971c2', description: 'Avant les règles suivantes : fatigue ou irritabilité possibles.' }
    }
  }
};
