# Guide de Tout Dans l'Agenda (TDA)

Ce guide explique comment l'application est construite et comment la modifier sans connaître la programmation à l'avance. Lis-le dans l'ordre la première fois, puis sers-t'en comme d'un aide-mémoire.

---

## 1. Ouvrir l'application

**Sur le téléphone :** installe l'APK (voir `aide.html` et `DEPLOIEMENT.md`). C'est la seule vraie version : il n'y a plus de version web.

**Pour un essai rapide sur l'ordinateur :** double-clique sur `index.html`. L'appli s'ouvre dans le navigateur : tâches, tri, moments de vie, agenda. Ce qui dépend d'Android (rappels appli fermée, widget, empreinte, menu Partager) ne fait simplement rien ; les rappels s'affichent en bandeau quand la page est ouverte.

---

## 2. Les trois langages, en une image

Une page web, c'est comme une maison :

| Langage | Rôle | Dans la maison | Fichier(s) |
|---|---|---|---|
| **HTML** | La structure : ce qui existe | Les murs, les pièces, les portes | `index.html` |
| **CSS** | L'apparence | La peinture, la déco | `css/style.css` |
| **JavaScript** | Le comportement | L'électricité, la plomberie | `js/*.js` |

Le navigateur lit le HTML, applique le CSS, puis exécute le JavaScript. Le JavaScript peut modifier la page à tout moment, par exemple pour afficher la liste des tâches.

---

## 3. La carte des fichiers

```
TDA - Tout Dans lAgenda/
├── index.html        Structure de la page (en-tête, zones, fenêtres)
├── css/style.css     Toute l'apparence (couleurs, tailles, mode sombre)
├── js/
│   ├── config.js     ⭐ LES RÉGLAGES : étiquettes, poids, moments, lien de don
│   ├── outils.js     Petits outils communs : durées en ms, protéger un texte, jours « AAAA-MM-JJ »
│   ├── vacances.js   Les périodes de vacances : quelles tâches sont gardées, lesquelles sont en pause
│   ├── stockage.js   Enregistrer / relire les données sur l'appareil
│   ├── moments.js    Savoir quel moment de vie est en cours
│   ├── priorite.js   ⭐ LE CALCUL DU SCORE et le tri des tâches
│   ├── rappels.js    Les rappels : liste à programmer + bandeau quand l'appli est ouverte
│   ├── recurrence.js Les dates des tâches qui reviennent (anniversaires, médicaments…)
│   ├── cycle.js      Suivi du cycle (option) : estimation des 4 phases, questions « Es-tu dans cette phase ? »
│   ├── agenda.js     L'onglet Agenda (vue mois / semaine) et la liste du widget
│   ├── modeles.js    Les modèles de l'assistant « Rappel récurrent » (questions + fabrication)
│   ├── programme.js  Le « programme » de la tâche du moment : calculé d'avance pour 48 h (notification + widget appli fermée)
│   ├── adaptation.js « On l'adapte ? » (après 3 reports) et l'onglet 🤝 Ensemble : quand proposer, adaptations, rappel de la semaine
│   ├── natif.js      Tout ce qui parle à Android : notification unique « tâche du moment » (et rappels), questions du cycle, sauvegarde, widget, empreinte
│   ├── verrou.js     Le verrouillage par code (et empreinte en option)
│   │   — Ci-dessus : les CALCULS (sans écran). Ci-dessous : l'ÉCRAN et les clics —
│   ├── ecran-commun.js     L'état (données en mémoire), raccourcis, bandeau, dates lisibles, sauverEtAfficher()
│   ├── ecran-liste.js      L'onglet Tâches : afficher(), C'est fait, Pas maintenant, étapes, récurrentes
│   ├── ecran-adaptation.js La fenêtre « On l'adapte ? », l'onglet 🤝 Ensemble et le réglage de son rappel
│   ├── ecran-formulaire.js Ajouter / modifier une tâche (rappel, répétition, étapes)
│   ├── ecran-assistant.js  L'assistant « 🔁 Rappel récurrent »
│   ├── ecran-agenda.js     L'onglet Agenda et le suivi du cycle (écran)
│   ├── ecran-reglages.js   ⚙️ Accueil à tuiles + une page par sujet (notifications, moments, code, sauvegarde, cycle)
│   ├── ecran-vacances.js   🏖️ La page ⚙️ Vacances, les cartes avant / pendant / après, « À voir avant de partir », la reprise
│   ├── ecran-developpement.js 🛠 Page « Développement » de ⚙️ (tests ; à retirer pour la version publique)
│   ├── ecran-sauvegarde.js Sauvegarder / restaurer (fichier)
│   ├── exemples.js         Les tâches d'exemple (« 👀 Voir un exemple »)
│   └── app.js        Le chef d'orchestre : démarrage, branchement des écrans, vérification régulière (tic)
├── tests/            Les tests automatiques (voir section 10 bis)
├── eslint.config.js  Le vérificateur automatique du code (ESLint)
├── aide.html, confidentialite.html, mentions-legales.html   Pages d'information (aussi dans l'appli)
├── pages/            Le site public : accueil + nettoyage de l'ancienne version web (voir DEPLOIEMENT.md)
├── DEPLOIEMENT.md    Comment GitHub fabrique l'APK et publie le site public
├── capacitor.config.json, package.json, android-ressources/   Appli Android (voir DEPLOIEMENT.md)
│   android-ressources/java/    Nos petits outils Android en Java (widget, empreinte, réglages de notifications, tâche du moment) — voir 7 quater
│   android-ressources/widget/  Apparence du widget d'écran d'accueil
├── .github/workflows/android.yml   GitHub fabrique l'APK tout seul à chaque modification
├── .github/workflows/pages.yml     GitHub publie le site public (pages fixes)
├── .github/workflows/verification.yml   GitHub vérifie le code (ESLint + tests) à chaque envoi et chaque lundi
├── icone.svg         L'icône (le τ dans son galet vert)
├── logo/             Le logo en grand (image d'origine et version sans fond)
├── GUIDE.md          Ce guide
├── RELAIS.md         Où on en est, et la suite
├── AGENTS.md         Règles du projet, commandes, pièges connus, procédure de vérification (pour un humain comme pour une IA)
└── CLAUDE.md         Renvoie vers AGENTS.md (pour Claude)
```

**Principe d'organisation :** chaque fichier JavaScript fait **une seule chose**. Ils sont chargés dans un ordre précis (en bas de `index.html`), car chacun utilise les précédents :

```
config → outils → stockage → moments → priorite → rappels → recurrence → cycle → agenda → modeles → natif → verrou
       → ecran-commun → ecran-liste → ecran-formulaire → ecran-assistant → ecran-agenda → ecran-reglages → ecran-sauvegarde → exemples → app → ecran-developpement
```

Tous rangent leurs fonctions dans un même « tiroir » global nommé `TDA` : `TDA.config`, `TDA.stockage`, `TDA.priorite`, `TDA.ecranListe`, etc. Ça évite les conflits de noms. Un fichier « ecran-… » appelle une fonction d'un autre écran par son tiroir (`TDA.ecranAgenda.afficherAgenda()`), et prend le socle commun en haut du fichier (`const { etat, $, … } = TDA.ecran;`).

**Deux familles de fichiers :** les fichiers de **calcul** (priorite, recurrence, rappels, cycle, agenda…) ne touchent jamais l'écran : on peut les tester tout seuls. Les fichiers **« ecran-… »** dessinent et réagissent aux clics ; chacun branche ses propres boutons dans sa fonction `brancher()`.

---

## 4. Ce qui se passe quand on clique : l'exemple de « C'est fait »

C'est le meilleur moyen de comprendre le code. Suivons un clic :

1. **Le bouton existe dans la page.** Il a été fabriqué par la fonction `afficher()` de `ecran-liste.js` avec deux attributs : `data-action="faire"` et `data-id="lq3k9x-a8f2c"` (l'identifiant de la tâche).
2. **Quelqu'un « écoute ».** Au démarrage, `brancher()` (dans `ecran-liste.js`, appelée par `app.js`) a dit : « quand on clique n'importe où dans la zone `maintenant`, appelle `surClicListe` ».
3. **`surClicListe` lit les attributs** : action = `faire`, id = `lq3k9x-a8f2c`. Il appelle donc `faire(id)`.
4. **`faire(id)` modifie les données** : il retrouve la tâche et remplit `faiteLe` avec la date du moment.
5. **`sauverEtAfficher()`** (dans `ecran-commun.js`) enregistre la liste (via `stockage.js`) puis appelle `afficher()`.
6. **`afficher()` redessine tout l'écran** à partir des données : la tâche faite disparaît de la liste et apparaît dans « Faites aujourd'hui ».
7. Un bandeau « Bravo, une de moins ! » s'affiche, avec un bouton **Annuler** qui appelle `defaire(id)`.

👉 **La règle d'or du projet :** on ne modifie jamais l'écran « à la main ». On modifie les **données**, puis on redessine. L'écran reflète donc toujours exactement les données.

---

## 5. Le calcul de priorité (`js/priorite.js`)

Les règles viennent de l'article « Comment prioriser ses tâches avec un TDAH » (le-tdah-au-quotidien.com). Elles reposent sur la **matrice d'Eisenhower**, qui range chaque tâche dans une des 4 cases :

| Case | Signification | Conseil affiché | Points |
|---|---|---|---|
| ① Urgent et important | | À faire maintenant | 400 |
| ② Important, pas urgent | Rapproche d'un objectif qui compte | À faire **avant** les urgences simples | 300 |
| ③ Urgent, pas important | | Déléguer si possible, sinon programmer | 200 |
| ④ Ni l'un ni l'autre | | À éliminer, ou à reporter | 100 |

L'écart de 100 points entre deux cases garantit qu'une tâche passe **toujours** devant celles de la case suivante. Attention à l'ordre voulu par l'article : la case ② passe avant la ③, pour ne pas vivre d'urgence en urgence.

**« Urgent » est aussi automatique.** Selon l'article, une tâche est urgente si son échéance est proche ou si elle demande beaucoup de temps. L'appli la rend donc urgente toute seule si :
- elle est cochée Urgent ;
- ou son échéance est dans moins de 3 jours (ou déjà dépassée) ;
- ou elle dure 2 h ou plus et doit être rendue dans moins de 7 jours.

**À l'intérieur d'une même case**, on ajoute de petits points :
- d'abord l'échéance la plus proche : +50 si dépassée, +40 si moins de 24 h, +30 si moins de 3 jours, +20 cette semaine, +10 ce mois-ci ;
- puis le **départage conseillé par l'article** (« la plus facile, ou celle dont on a envie ») : 🌿 Agréable +8, ⚡ tâche de 15 min ou moins +8, ✨ Nouveau +3, ⌛ +1 par jour d'attente (au maximum +5).

« Nouveau » ne compte que pour 3 points, car selon l'article la nouveauté attire déjà trop l'attention d'un cerveau TDAH.

**Exemple :** « Envoyer le dossier de la CAF » est cochée *Important* et doit être rendue demain : elle devient urgente toute seule et tombe en case ① (+400). Échéance dans moins de 24 h (+40), créée il y a 3 jours (+3). Score : **443**.

Dans l'appli, le bouton « Pourquoi ? » d'une tâche affiche ce détail.

**Autres règles de l'article reprises dans l'appli :**
- **« Nouveau » est automatique** : une tâche créée depuis moins de 48 h (`NOUVEAU_DUREE_HEURES`).
- **Le rappel est facultatif** (depuis le 29/11) : « Pas de rappel », « X heure(s) / X jour(s) avant l'échéance » ou « À une date précise » (`lireRappel()` et `majChampsRappel()` dans `ecran-formulaire.js` ; le choix est gardé dans `tache.rappelAvant`). Il reste nécessaire pour une tâche qui se répète. « Pas maintenant » reprogramme le rappel à la fin du report.
- **La durée est affichée avec un tiers de marge** (`MARGE_DUREE`).
- **Découper en étapes** : une zone « une étape par ligne », cochables sur la carte « Maintenant ». L'appli suggère de découper toute tâche d'une heure ou plus.
- **Un verbe d'action** : c'est rappelé dans le formulaire.
- **Les repères d'échéance** : boutons Aujourd'hui, Cette semaine, Semaine prochaine, Ce mois-ci, Plus tard.

**Pour changer les règles :** ouvre `js/config.js` (sections `QUADRANTS`, `REGLES`, `POIDS`, `PALIERS_ECHEANCE`), change un nombre, enregistre, puis recharge la page.

---

## 6. Les moments de vie (`js/moments.js`)

Un moment de vie (Travail, Perso…) possède une ou plusieurs **plages** : des jours de la semaine, une heure de début et une heure de fin. Par défaut :

- 💼 **Travail** : du lundi au vendredi, de 9 h à 18 h
- 🏡 **Perso** : du lundi au vendredi de 18 h à 22 h, et le week-end de 9 h à 22 h
- 🕒 **N'importe quand** : toujours actif (moment spécial, non modifiable)

L'écran principal n'affiche que les tâches des moments **actifs maintenant**, plus celles « N'importe quand ». C'est ce qui sépare le travail de la vie perso : le soir, les tâches pro disparaissent. La case **« Tous les moments »** permet de tout voir quand même.

Les utilisateurs modifient leurs moments dans ⚙️ Réglages → 🕒 Moments de vie (enregistré tout de suite ; supprimer un moment demande confirmation). Les valeurs de `config.js` ne servent qu'au tout premier lancement.

Les plages qui passent minuit (ex. 22:00 → 02:00) sont gérées.

---

## 7. Les rappels

Il y a deux mécanismes complémentaires. **Rien ne sort du téléphone : aucun serveur.**

**a) Appli fermée : Android déclenche les rappels.** La liste est calculée par `TDA.rappels.aVenir()`. Depuis tda-v51 (**une seule notification**, voir 7 ter), les rappels des tâches font partie du programme de la notification « tâche du moment » (`js/programme.js` → `TacheDuMomentTDA.java`) ; seules les questions du cycle et le rappel de la semaine de l'onglet 🤝 restent programmés à part par `TDA.natif.planifier()`. Android les déclenche comme des alarmes : appli fermée, sans Internet.

**b) Appli ouverte (`js/rappels.js`).** Toutes les 30 secondes, l'appli vérifie si un rappel est arrivé à l'heure : elle note la tâche « déjà rappelée » et affiche un bandeau dans l'appli.

**Garde-fou.** Si Android refuse les notifications (première ouverture, ou autorisation retirée), l'appli le détecte au démarrage et au retour dans l'appli (`verifierRappels()` dans `ecran-reglages.js`, qui s'appuie sur `TDA.natif.verifier()`). Elle affiche alors un bandeau rouge « ⚠️ Tes rappels sont coupés » avec un bouton qui redemande l'autorisation (`TDA.natif.reactiver()`). Si la personne a déjà refusé, Android ne repose plus la question : le bouton ouvre alors directement la page « Notifications » de TDA dans les réglages du téléphone (outil Java `ReglagesPlugin.java`) ; au retour, l'appli revérifie toute seule.

**Vérifier que ça marche.** Dans ⚙️ → 🛠 Développement (page de tests), la ligne « Dernière vérification » indique si tout va bien. Le bouton « 🔔 Envoyer une notification de test » programme une notification dans 10 secondes : ferme l'appli pour vérifier qu'elle arrive.

---

## 7 bis. Les rappels récurrents (`js/recurrence.js` et `js/modeles.js`)

**Créer : l'assistant.** Le bouton « 🔁 Rappel récurrent » ouvre un assistant. On choisit un modèle, puis on répond à quelques questions :

| Modèle | Questions | Ce qui est créé |
|---|---|---|
| 🎂 Anniversaire | De qui, date de naissance, afficher l'âge (si l'année est connue), heure, rappel X jours avant pour le cadeau | 1 tâche par an, plus « Trouver un cadeau » X jours avant (avec ses étapes). Si l'année est connue, l'âge s'affiche dans le titre, par exemple « (37 ans) », et se met à jour chaque année (`majAge()` dans `ecran-liste.js`, grâce au champ `anneeNaissance`) |
| 💊 Médicament | Nom, combien de fois par jour et à quelles heures, tous les jours, certains jours ou tous les N jours, à partir de quand, pendant combien de temps (pas d'arrêt / N jours / jusqu'au…) | 1 tâche par prise |
| 🧾 Facture ou paiement | Quoi, prochaine échéance, mois / 3 mois / an, prévenir X jours avant | 1 tâche, avec l'échéance comme date limite |
| 📄 Renouvellement | Quoi, date limite, tous les N mois ou ans, prévenir X jours avant | idem |
| 📅 Chaque semaine | Quoi, quels jours, heure | 1 tâche |
| 🌱 Tous les N jours | Quoi, tous les combien de jours, à partir de quand, heure | 1 tâche |
| ✏️ Personnalisé | Toutes les options | 1 tâche par heure |

Les tâches créées ensemble (les prises d'un médicament, l'anniversaire et son cadeau) forment une **série** (champ `groupe`). On peut les supprimer d'un coup avec « Supprimer toute la série ».

**Personnaliser.** Chaque rappel se modifie ensuite avec ✎, dans le formulaire habituel : rappel, « Répéter », espacement, jours, « jusqu'au », priorités, étapes… Le bloc « Répéter » n'apparaît qu'en modification : pour créer, on passe par l'assistant.

**Ajouter un modèle** (fichier `js/modeles.js`) : copie un modèle de la liste `MODELES`, puis change son `id`, ses textes, ses `champs` (les questions) et sa fonction `construire` (qui transforme les réponses en tâches). L'assistant affiche les questions tout seul. Les heures proposées par défaut sont dans `config.js` (`ASSISTANT`).

**La règle de répétition.** Elle est enregistrée dans la tâche, par exemple :

```json
"recurrence": { "unite": "jour", "intervalle": 1, "jours": [], "ancre": "2026-11-25T07:00:00.000Z", "fin": null }
```

L'**ancre** est la première date. Toutes les dates suivantes sont calculées à partir d'elle, et non en ajoutant un jour à la date précédente. Ainsi l'heure ne glisse pas au changement d'heure, et un anniversaire le 29 février tombe le 28 février les années non bissextiles. **fin** est la dernière date incluse ; `null` signifie « pas d'arrêt prévu ».

**Quand on coche « C'est fait »** (`faireRecurrente()` dans `ecran-liste.js`) : une copie est rangée dans « Faites aujourd'hui » (l'historique, qu'on peut annuler), et la tâche passe à sa prochaine date. S'il n'y a plus de date (fin du traitement), la tâche est simplement terminée.

**Pour ne pas encombrer la liste**, une tâche récurrente n'apparaît que 30 min avant son rappel (`RECURRENCE.AFFICHER_AVANT_MINUTES`). Le reste du temps, elle attend dans « 🔁 Récurrentes à venir ». Une occurrence oubliée est rattrapée : la tâche passe à la date la plus récente (`rattraperRecurrentes()`).

**Rappels appli fermée.** `TDA.rappels.aVenir()` donne à Android les prochaines dates à l'avance (14 au plus, dans les 31 jours : `RECURRENCE.A_L_AVANCE_NOMBRE` / `A_L_AVANCE_JOURS`). Le rappel de demain arrive donc même si l'appli n'a pas été rouverte.

---

## 7 ter. L'appli Android (`js/natif.js`)

L'appli est écrite en HTML, CSS et JS, puis emballée en vrai fichier APK par GitHub avec Capacitor. Les rappels sont programmés **par Android lui-même**, comme des alarmes : pas d'Internet, pas de serveur.

Comment le code sait où il tourne : `TDA.natif.estNatif()` renvoie `true` dans l'appli Android. Ouverte dans un navigateur (essai sur l'ordinateur), les fonctions de `natif.js` ne font rien.

Les rappels des tâches (liste de `TDA.rappels.aVenir()`, 400 au plus : `PROGRAMME.MAX_RAPPELS`) partent avec le programme de la notification unique (voir plus bas). `natif.js` ne programme plus à part que les questions du cycle et le rappel de l'onglet 🤝 : à chaque modification, il annule tout et les reprogramme.

### Les rappels « avant l'heure »
Toujours mis, sans rien choisir : 1 h puis 15 min avant l'**échéance** (ou avant le rappel si la tâche n'a pas d'échéance ; voir `TDA.rappels.heureDeReference()`), puis « ⏰ C'est l'heure ! » à l'heure même de l'échéance (`RAPPEL_A_L_ECHEANCE`, depuis tda-v39 ; champ `aLHeure`, pas de doublon si le rappel choisi tombe pile à l'échéance). Un rappel « avant » déjà passé à la création de la tâche saute (choix de Max, 01/12). En plus du rappel choisi (facultatif), Android reçoit deux petits rappels : « 🔔 Dans 1 h — Vitamine » puis « 🔔 Dans 15 min » (nom sur la 2ᵉ ligne depuis tda-v55) (`PRE_RAPPELS_MINUTES`). `TDA.rappels.aVenir()` les ajoute avec un champ `avant`. Appli ouverte, `rappels.js` les montre aussi et note ceux déjà faits dans `tache.preRappelsFaits`.

**Rappels hors du moment de vie** (depuis tda-v50, demande de Max du 06/12) : un rappel d'une tâche rangée dans un moment (ex. « Travail ») qui tomberait **hors de ce moment** (le week-end, le soir…) ne sonne pas. `selonLeMoment()` (`js/rappels.js`) le remplace par **un seul** « ⏰ titre — C'est le moment ! » au **début du prochain créneau** du moment (`TDA.moments.prochainDebut()`). Appli ouverte, pas de bandeau hors du moment ; le rappel choisi attend le début du moment. Les tâches « N'importe quand » ne changent pas.

### La tâche « en cours » et la notification « tâche du moment » (depuis tda-v43, vivante appli fermée depuis tda-v45)
- **Tâche en cours** : bouton « ▶️ Je commence » sur la carte « Maintenant » → champ `tache.commenceeLe`. Une seule à la fois (commencer une tâche remet les autres à zéro). Elle passe en tête de « Maintenant », même si elle appartient à un autre moment de vie (`TDA.priorite.enCoursEnTete()`), avec l'étiquette « ▶️ En cours » et un bouton « ⏸ Pause ». « C'est fait », « Pas maintenant » ou « Pause » la sortent de l'état en cours (`TDA.priorite.estEnCours()`).
- **Le programme calculé d'avance** (`js/programme.js`, testé) : appli fermée, aucun JavaScript ne tourne. À chaque `afficher()`, l'appli calcule donc pour les 48 prochaines heures (`PROGRAMME.HEURES`) la liste des tâches du moment **à chaque instant où elle peut changer** (début / fin d'un moment de vie, fin d'un report, entrée d'une récurrente, échéance et seuils d'urgence, fin de « Nouveau », + chaque heure pleine). Résultat : des « étapes » `{ des, ordre: [[id, case]], enCours }` (seulement celles qui changent quelque chose, 300 au plus) et les `titres` (en entier depuis tda-v52 ; null si masqués). Depuis tda-v55 (choix de Max), le **nom va sur la 2ᵉ ligne** (écriture plus fine, plus de lettres visibles repliée) ; 1ʳᵉ ligne « 🎯 C'est la tâche du moment » (`EN_COURS.TITRE_DU_MOMENT`) ou, pour un rappel, « 🔔 Dans 15 min » / « ⏰ C'est l'heure ! » (`TDA.rappels.texteNotification`). Repliée, Android ne montre qu'une ligne par champ ; dépliée, le style « grand texte » (`enEntier`, Java) affiche tout le nom. `TDA.natif.majTacheDuMoment()` les envoie à Java, seulement si quelque chose a changé.
- **Java fait le reste** (`TacheDuMomentTDA.java`, voir 7 quater) : il affiche l'étape de l'heure actuelle, programme une **alarme** pour la suivante (à la minute près), et redessine aussi le **widget** (nombre et carte « 🎯 À faire »). Après un redémarrage du téléphone ou une mise à jour de l'appli, il reprogramme tout. Java ne calcule aucune priorité : toute la logique reste en JavaScript.
- **Balayée = elle revient** : depuis Android 14, une notification « fixe » (`ongoing`) peut quand même être balayée (règle de Google). Java en est prévenu et la réaffiche, **en silence**, après le délai choisi dans ⚙️ : tout de suite / après 10 s (par défaut) / après 30 s / à la prochaine tâche (`EN_COURS.RETOUR_APRES_BALAYAGE`, `reglages.retourBalayage`). En veille profonde, Android peut retarder ce retour.
- **Boutons sans ouvrir l'appli** : « ▶️ Je commence » / « ✅ C'est fait » de cette notification sont reçus par Java, qui les note dans une **file d'attente** (`ProgrammeTDA.java`) et met tout de suite à jour la notification (« ▶️ En cours » ou tâche suivante) et le widget. À la prochaine ouverture (ou au retour dans l'appli), `TDA.ecranListe.appliquerActionsNotification()` applique ces appuis aux tâches, à l'heure où ils ont eu lieu, puis le programme suivant dit à Java de les oublier (`actionsJusqua`). Java ne touche jamais aux tâches elles-mêmes.
- **Une seule notification (depuis tda-v51, demande de Max du 09/12)** : les rappels des tâches ne s'ajoutent plus à côté. `TDA.programme.calculer()` renvoie aussi `rappels` (`{ quand, id, nom, titre, texte }`, l'id est celui de la **tâche**) et `aFaire` (les tâches pas encore faites). À l'heure d'un rappel, Java (`ProgrammeTDA.choisirRappel`) le montre **à la place** de la tâche du moment, sur le canal « Rappels » : il **sonne une fois** (`rappelSonne`), avec ses boutons « ▶️ Je commence » / « ✅ C'est fait » (sans ouvrir l'appli). La tâche du moment revient **en silence** après `retourRappelSecondes` (**1 min par défaut**, `EN_COURS.RETOUR_APRES_RAPPEL`, `reglages.retourRappel`, réglable **seulement dans 🛠 Développement** : 1 min / 5 min / seulement après un bouton ou un balayage), ou tout de suite après un bouton ou un balayage (`rappelVu`). Java garde le rappel montré (`rappelRetenu`), car l'appli ne renvoie que les rappels à venir ; il le retire si sa tâche est cochée (bouton, ou dans l'appli : `aFaire`). Plusieurs rappels à la même minute : un seul, dont le texte annonce les autres (« · + 2 autres rappels », `regrouperMemeMinute`). Tâche du moment coupée dans ⚙️ : le rappel reste affiché comme une notification ordinaire, jusqu'au rappel suivant (qui le remplace), à un bouton ou à un balayage. Les questions du cycle et le rappel de la semaine de l'onglet 🤝 restent des notifications à part (plugin).
- **Réglages ⚙️** (page « 🔔 Rappels et notifications ») : `reglages.enCoursActif` (activée par défaut) ; le nom des tâches suit **la même case que le widget**, `reglages.widgetTitres` (visible par défaut ; seul `false` le masque) ; `reglages.retourBalayage`. Textes dans `TDA.config.EN_COURS`. Numéro réservé 2, canal `en-cours` (importance haute, sans vibration, contenu caché sur l'écran verrouillé).
- **Limites** : Android range lui-même les notifications (1ʳᵉ place très probable, jamais garantie). La notification suit « Maintenant » **sans** la case « Tous les moments ». Une tâche cochée appli fermée ne déclenche plus ses rappels (depuis tda-v51) ; une tâche **récurrente** cochée ainsi disparaît de la notification jusqu'à la prochaine ouverture (c'est l'appli qui calcule sa date suivante). Au-delà de 48 h sans ouvrir l'appli, la dernière étape reste affichée.


---

## 7 quater. Widget et verrouillage : nos outils Android « maison »

Certaines choses n'existent pas en JavaScript : un **widget** d'écran d'accueil, la **fenêtre d'empreinte** d'Android, et tout ce qui doit marcher **appli fermée** (la notification « tâche du moment »). On les a écrites en **Java** (le langage d'Android), dans `android-ressources/java/`. GitHub les copie dans le projet Android au moment de fabriquer l'APK (`android.yml`). On ne peut pas les essayer dans le navigateur : seulement sur le téléphone.

| Fichier | Rôle |
|---|---|
| `MainActivity.java` | L'écran principal : déclare nos outils (`…Plugin.java`) pour que le JavaScript puisse les appeler |
| `WidgetTDA.java` + `android-ressources/widget/` | Le widget (4 × 3 par défaut) : en-tête (logo, nom, pastille « 👉 3 à faire ») + une carte **« 🎯 À faire »** (les 4 premières tâches du moment, **dans l'ordre de priorité de l'appli**, numérotées, avec le numéro de case ①②③④ ; sans titre : le nom de la case) + **3 cartes, une par jour** (aujourd'hui mis en avant, demain, après-demain). Chaque tâche = une petite étiquette (`layout/widget_tache.xml`) : icône du type (📅 échéance, 🔔 rappel, 🔁 récurrente) + heure, et le titre seulement si l'option « Afficher le nom des tâches sur le widget » est cochée dans ⚙️. 3 tâches visibles par jour, puis « + N autres » ; jour vide = « 🌿 Libre ! » (`layout/widget_note.xml`). Les heures passées disparaissent seules (redessiné toutes les 30 min). Jamais rien du cycle. Le toucher ouvre l'appli |
| `WidgetPlugin.java` | Reçoit `{ nombre, nom, agenda, priorites }` envoyé par `TDA.natif.majWidget()` (appelé à chaque `afficher()` ; agenda = texte JSON fabriqué par `TDA.agenda.pourWidget()`) |
| `VerrouPlugin.java` | Ouvre la fenêtre d'empreinte d'Android. Refuse volontairement le code du téléphone |
| `ReglagesPlugin.java` | Ouvre la page « Notifications » de l'appli dans les réglages du téléphone |
| `TacheDuMomentPlugin.java` | Reçoit le programme de la tâche du moment (`programmer`) et rend les boutons appuyés appli fermée (`lireActions`) |
| `ProgrammeTDA.java` | La mémoire de la tâche du moment : programme rangé, file d'attente des boutons, choix de l'étape actuelle (`calculer`, sans Android, essayable seul). Le widget s'en sert aussi |
| `TacheDuMomentTDA.java` | Le « récepteur » réveillé par Android même appli fermée (alarme de l'étape suivante, balayage, boutons, redémarrage, mise à jour) : affiche la notification, redessine le widget, reprogramme l'alarme. Déclaré dans le manifeste par `android.yml` |

**Le verrouillage** (`js/verrou.js`) : option des réglages. Le **code est propre à l'appli** (4 à 6 chiffres), pour qu'on puisse prêter son téléphone et son code sans donner accès à l'appli. Le code n'est jamais rangé : seulement son « empreinte » (calcul PBKDF2, à sens unique). L'empreinte digitale est un raccourci facultatif (pas de visage sur Android : la plupart des téléphones, dont Xiaomi, ne le prêtent pas aux applis ; Face ID prévu pour la version iPhone). Après 5 erreurs, il faut patienter (30 s, puis 1 min, 2 min…). Enlever le verrou, changer le code ou retirer l'empreinte demande d'abord le code actuel (fenêtre « C'est bien toi ? »). Si le téléphone refuse l'empreinte, les réglages affichent la raison donnée par Android (`RAISONS` dans `verrou.js`). On reverrouille quand on revient après au moins `VERROU_APRES_MINUTES` d'absence. **Code oublié** (et sans empreinte) : aucun moyen de le retrouver, il faut réinstaller l'appli (tâches perdues sauf sauvegarde).

## 7 quinquies. L'onglet Agenda et le suivi du cycle (`js/agenda.js`, `js/cycle.js`)

- **Agenda** : les tâches qui ont une **échéance** (sinon un **rappel**) sont rangées par jour ; une tâche récurrente apparaît à chacune de ses dates. Vue **mois** (toucher un jour = son détail) ou **semaine**. Les tâches sans date n'y sont pas.
- **Suivi du cycle** (option, désactivée par défaut, activée dans ⚙️ après un **consentement explicite**) : la personne note ses dates de règles ; `cycle.js` estime les 4 phases (menstruelle = jours de règles ; ovulatoire = 3 jours autour du 14ᵉ jour avant les règles suivantes ; folliculaire entre les deux ; lutéale ensuite). Durées = moyenne des 6 derniers cycles connus, sinon ce que la personne a indiqué. Sur le calendrier : fond teinté de la couleur de la phase, **contour pointillé = estimation**.
- **« Es-tu dans cette phase ? »** : **une question chaque jour** (depuis tda-v50, demande de Max du 06/12) : carte « Petit point du jour 🌿 » en haut de la vue Tâches, et notification à 9 h dans l'appli Android (programmée pour les `NOTIF_JOURS` jours à venir). Règles suivantes, dès la date prévue : **Oui / Pas encore** (« Pas encore » → redemandé chaque jour jusqu'au « Oui » ; avant tda-v50, l'appli se taisait pour toujours après 3 « Pas encore »). Pendant les règles, dès le 2ᵉ jour : **Oui, encore / C'est fini**, chaque jour. Le reste du cycle : la phase estimée du jour, **Oui / Non / Je ne sais pas** (gardé dans l'historique `reponses`, clé `début|phase|jour`). « Plus tard » cache la question jusqu'au lendemain.
- **Confidentialité** : données de santé → uniquement dans `localStorage` (`tda.cycle`), jamais envoyées nulle part, jamais sur le widget, **pas dans le fichier de sauvegarde** (non chiffré). Notifications discrètes (`NOTIF_TITRE` / `NOTIF_TEXTE` dans `config.js`). « Désactiver » efface tout.
- Tous les réglages (durées par défaut, heure de la question, jours de notifications programmés d'avance, textes, couleurs des phases) sont dans `TDA.config.CYCLE`.

## 7 sexies. « On l'adapte ? » et l'onglet 🤝 Ensemble (`js/adaptation.js`, `js/ecran-adaptation.js`, depuis tda-v49)

- **Pourquoi** : une tâche reportée encore et encore n'est pas un échec, c'est souvent une tâche **mal taillée**. Chaque « ⏭ Pas maintenant » est compté (champ `reports`). Au 3ᵉ (`ADAPTATION.SEUIL_REPORTS`), la fenêtre « On l'adapte ? 🌱 » s'ouvre, **au plus une fois tous les 7 jours** pour une même tâche (`REPROPOSER_APRES_JOURS`, champ `adaptationProposeeLe`). « Laisser comme ça » est toujours possible. Aucun compteur n'est jamais montré.
- **« Qu'est-ce qui bloque ? »** (liste `ADAPTATION.BLOCAGES` dans `config.js`, chaque blocage a un `type`) :
  - trop grosse / pas par où commencer → une **toute petite première étape** (2 à 5 min), ajoutée **en tête** des étapes ;
  - il me manque quelque chose → étape « Obtenir : … » en tête ;
  - désagréable → l'associer à quelque chose d'agréable (« 🎧 Je la fais avec ma playlist ») ;
  - jamais le bon moment → plan **« Si…, alors… »** (intentions de mise en œuvre, Gollwitzer) ;
  - (ces deux plans sont rangés dans le champ `plan`, affiché « 💡 » sur la carte « Maintenant ») ;
  - je préfère la faire avec quelqu'un → onglet 🤝 Ensemble ;
  - plus utile → supprimée, avec « Annuler » dans le bandeau.
  Après une adaptation, le compteur repart à zéro.
- **Onglet 🤝 Ensemble** (champ `aide: { avec, depuis }`) : la tâche quitte « Maintenant », la liste, le widget et la notification « tâche du moment » (`repartirTaches` dans `ecran-liste.js`, `tachesDuMoment` dans `programme.js`). Elle reste dans l'Agenda si elle a une date, et ses rappels d'échéance restent. Boutons : ✅ C'est fait, 📤 Prévenir (menu Partager d'Android avec un message tout prêt, `MESSAGE_AIDE` ; rien n'est envoyé tout seul), ↩ Remettre dans mes tâches.
- **Rappel de la semaine** : « 🤝 Ensemble — N tâches t'attendent. Tu cales un moment avec quelqu'un ? », programmé sur le téléphone pour les 4 prochaines semaines (`natif.js`, comme les questions du cycle), **seulement si l'onglet n'est pas vide**. Jamais le titre des tâches. Le toucher ouvre l'onglet 🤝. Réglable dans ⚙️ → 🔔 (activé, jour, heure ; samedi 10 h par défaut : `ADAPTATION.RAPPEL_AIDE`, réglages `aideRappelActif` / `aideRappelJour` / `aideRappelHeure`).

## 7 septies. Les périodes de vacances (`js/vacances.js`, depuis tda-v56)

Les calculs sont dans `js/vacances.js`, l'écran dans `js/ecran-vacances.js` (depuis tda-v57), les réglages dans `VACANCES` (`js/config.js`).

- **Une période** : `{ id, nom, debut, fin, momentsEnPause }`, rangée dans `tda.vacances` et incluse dans le fichier de sauvegarde. Les jours `debut` et `fin` sont inclus tous les deux.
- **Gardée ou en pause** (`estGardee`) : un médicament (champ `medicament`, posé par l'assistant 💊) est toujours gardé ; puis « Garder pendant les vacances » (champ `gardeeEnVacances`) ; puis une tâche commencée depuis le départ ; sinon seulement ⭐ Important, hors des moments coupés (« Travail »).
- **La même question partout** : `TDA.vacances.estEnPause(tache, vacances, date)`, dans la liste (`repartirTaches`), la notification (`programme.js`), les rappels (`aVenir`, `verifierArrives`), l'agenda du widget et le rappel 🤝. Une tâche en pause n'est jamais modifiée ni supprimée.
- **Appli fermée** : le programme ne couvre que 48 h, donc `instantsDesVacances` y ajoute le jour du départ et celui du retour (jusqu'à `PROGRAMME.VACANCES_JOURS` jours à l'avance).
- **Au retour** : pas de rafale de rappels manqués. Une récurrente qui revient au moins chaque semaine passe à sa prochaine date (`sauterDate`) ; une plus rare attend dans la liste.
- **⚙️ → 🏖️ Vacances** : ajouter, modifier, supprimer, « Terminer maintenant » (le dernier jour devient hier). Tout changement passe par `enregistrerVacances()` : périodes rangées **avant** de reprogrammer les rappels.
- **Une seule carte à la fois** en haut des Tâches (`htmlZone`) : « 🧳 Vacances : demain » (dès `DEPART_PROPOSE_JOURS` jours avant, s'il reste des tâches jamais montrées), « 🏖️ En vacances jusqu'au… », puis « 🌿 Bon retour ! » (`RETOUR_PROPOSE_JOURS` jours).
- **« À voir avant de partir »** (`aVoirAvant`) : récurrentes, échéances pendant ou juste après, rappels qui se tairaient (y compris un rappel du samedi décalé au lundi du départ), tâches marquées Urgent. Cocher = champ `gardeeEnVacances`, qui reste valable pour les vacances suivantes. Les tâches déjà montrées sont notées dans `departVus`.
- **Anciens médicaments sans marque** (créés avant tda-v56) : une récurrente « Prendre … » est gardée d'office dès l'enregistrement de la période ; on peut la décocher.
- **« On reprend en douceur »** (`aReprendre`, `proposerJours`, `deplacer`) : un jour proposé pour chaque tâche dont la date est passée pendant sa pause, `REPRISE_PAR_JOUR` par jour au plus, à la même heure, un jour où son moment existe. Jusque-là, elle attend dans « Reportées ». « Laisser comme ça » ne change rien.
- **Pendant** : zone « En pause » (bouton « Garder »), jours marqués d'un trait dans l'Agenda, message quand une tâche ajoutée est aussitôt en pause.

## 8. Les données

Les données sont stockées dans le **localStorage** du navigateur, un petit espace propre à chaque site et à chaque appareil. Rien n'est envoyé sur Internet.

Une tâche ressemble à ceci (c'est du **JSON**, un format texte pour décrire des objets) :

```json
{
  "id": "lq3k9x-a8f2c",
  "titre": "Appeler le médecin",
  "etiquettes": ["urgent", "important"],
  "etapes": [{ "texte": "Trouver le numéro", "fait": false }],
  "moment": "perso",
  "echeance": "2026-11-25T17:00:00.000Z",
  "duree": 5,
  "rappel": "2026-11-24T08:00:00.000Z",
  "rappelEnvoye": false,
  "creeLe": "2026-11-23T19:00:00.000Z",
  "faiteLe": null,
  "reporteJusqua": null
}
```

Les dates sont en heure universelle (le `Z` final) ; l'affichage les convertit en heure locale.

⚠️ Si l'utilisateur désinstalle l'appli ou efface ses données, ses tâches disparaissent. Trois protections, toutes sans serveur :
- **Stockage persistant** : au démarrage, `TDA.stockage.demanderPersistance()` demande au système de ne pas effacer les données de lui-même (manque de place). Ça ne protège pas d'un effacement manuel.
- **Sauvegarder / Restaurer** (réglages) : un fichier `.json`. Dans l'appli, « Sauvegarder » ouvre le menu Partager d'Android (`TDA.natif.partagerFichier()`) pour l'envoyer vers Drive, e-mail… ; en essai sur l'ordinateur, le fichier est téléchargé. « Restaurer » demande confirmation avant de remplacer la liste. C'est aussi la façon de changer de téléphone.
- **Rappel doux** : au démarrage, s'il y a des tâches et aucune sauvegarde depuis `SAUVEGARDE_RAPPEL_JOURS` (config.js, 14 j), un bandeau propose de sauvegarder (au plus une fois par jour).

**Changer de façon de ranger les données :** seul `stockage.js` devra changer. Le reste de l'appli ne sait pas *où* sont rangées les données, il appelle simplement `TDA.stockage.lireTaches()`.

---

## 9. Recettes de modifications courantes

**Ton de l'appli :** on **tutoie** (ton professionnel et amical, sans familiarité), sauf dans les pages juridiques (`confidentialite.html`, `mentions-legales.html`).


| Je veux… | Où | Quoi faire |
|---|---|---|
| Changer l'importance d'un critère | `js/config.js` → `POIDS` | Modifier le nombre |
| Changer quand une tâche devient urgente toute seule | `js/config.js` → `REGLES` | Modifier les nombres de jours ou de minutes |
| Changer la durée pendant laquelle une tâche est « Nouvelle » | `js/config.js` | `NOUVEAU_DUREE_HEURES` |
| Changer les choix de « Pas maintenant » (1 h, 3 h…) | `js/config.js` | `REPORTS_MINUTES` (en minutes) |
| Changer les rappels « avant l'heure » | `js/config.js` | `PRE_RAPPELS_MINUTES` (`[60, 15]` ; `[]` = aucun) ; pour l'apparition des tâches récurrentes : `RECURRENCE.AFFICHER_AVANT_MINUTES` |
| Changer le délai avant de reverrouiller | `js/config.js` | `VERROU_APRES_MINUTES` |
| Afficher le bouton de don | `js/config.js` | Mettre l'adresse dans `LIEN_DON` |
| Changer une couleur générale | `css/style.css` | Variables au début du fichier (`--principal`, `--fond`…) |
| Changer le logo / l'icône | `logo/` | Le logo est une **image** fournie par Max, **à ne jamais retoucher** (`logo/logo-tda-original.png` = modèle exact, fond transparent ; `logo/logo-tda.png` = la même, recadrée dans un carré de 1024 px). Pour le changer : remplacer `logo-tda-original.png`, puis lancer `python3 logo/fabriquer-icones-appli.py` (refait `logo-tda.png`, `icone.svg` et les 5 tailles Android de `android-ressources/icones/`, galet entier dans le disque visible) et `python3 logo/fabriquer-icones-notification.py` (icônes des notifications) ; puis augmenter `VERSION` dans `js/config.js`. Le plus simple : demander à Claude |
| **Changer le nom de l'appli** | plusieurs fichiers | 1) `js/config.js` → `NOM` ; 2) `capacitor.config.json` → `appName` (nom sous l'icône Android) ; 3) les titres des pages HTML, y compris `pages/index.html` (chercher « Tout Dans l'Agenda » avec `Ctrl + Maj + F` dans VS Code) ; 4) `android-ressources/widget/values/widget_tda.xml` si le nom y figure. Ne **jamais** changer `appId` dans `capacitor.config.json` |
| Changer un texte affiché | `index.html` ou le fichier `js/ecran-…` de l'écran concerné | Chercher le texte (`Ctrl + F`) et le remplacer |
| Publier une nouvelle version | `js/config.js` | Augmenter `VERSION` (`tda-v33` → `tda-v34`). Le numéro s'affiche en bas de l'appli avec celui de l'APK (« Version 1.27 · tda-v33 ») : c'est le moyen de vérifier qu'un téléphone est à jour |

⚠️ Ne change jamais l'`id` d'une étiquette ou d'un moment déjà utilisé : les tâches existantes y font référence. Change seulement le `nom`.

---

## 10. Quand quelque chose ne marche pas

1. Appuie sur **F12** dans le navigateur, puis ouvre l'onglet **Console**. Les erreurs JavaScript y apparaissent en rouge, avec le nom du fichier et le numéro de ligne.
2. L'onglet **Application → Local Storage** montre les données enregistrées (`tda.taches`, `tda.moments`). On peut les lire et les supprimer.
3. Une erreur fréquente après une modification : une **virgule** ou une **accolade** oubliée dans `config.js`. La console indique la ligne.
4. Après une modification, recharge la page avec **Ctrl + F5** (rechargement forcé).

Un éditeur gratuit comme **Visual Studio Code** colore le code et signale beaucoup d'erreurs avant même de recharger.

---

## 10 bis. Les tests et la vérification automatique

Le code est protégé par un **filet de sécurité** : on peut le réorganiser sans risquer de changer ce que fait l'appli.

- **`tests/calculs.test.js`** : des cas vérifiés à la main (31 du mois, 29 février, changement d'heure, rappels 1 h / 15 min avant, ordre des priorités…) et un **instantané** de centaines de calculs (`tests/instantanes/calculs.json`). Si un résultat change, le test échoue.
- **`tests/ecran.js`** : ouvre l'appli dans Chrome **sans écran**, à une date figée, fait un parcours type (exemple, formulaire, assistant, réglages, cycle, agenda, C'est fait, sauvegarde…) et compare le HTML de la page à chaque étape avec `tests/instantanes/ecran.json`.
- **ESLint** (`eslint.config.js`) relit le code : erreurs probables (variable inutilisée, nom mal tapé) et avertissements (fonction trop longue ou trop compliquée).

**Qui les lance ?** GitHub, tout seul, à chaque envoi et chaque lundi matin (`.github/workflows/verification.yml`). Résultat dans l'onglet **Actions** du dépôt : ✅ ou ❌ (GitHub envoie un e-mail en cas de ❌).

**Un changement VOULU de l'écran ou d'un calcul** (nouvelle fonction, texte modifié) fait échouer l'instantané : c'est normal. On relance avec `MAJ_INSTANTANES=1` pour réenregistrer, et on **relit la différence** avant de l'envoyer (voir `AGENTS.md`).

---

## 11. Petit glossaire

- **Fonction** : un bloc de code qui porte un nom et qu'on peut appeler (`faire(id)`).
- **Objet** : un ensemble de paires `clé: valeur` entre accolades, comme une fiche (`{ titre: '…', duree: 5 }`).
- **Tableau** : une liste entre crochets (`['urgent', 'important']`).
- **Événement** : quelque chose qui arrive (un clic, une saisie). On y « branche » une fonction avec `addEventListener`.
- **DOM** : la page telle que le JavaScript la voit et la modifie.
- **localStorage** : le petit espace de stockage du navigateur.
- **Capacitor** : l'outil qui emballe nos fichiers HTML/CSS/JS dans une vraie appli Android (et plus tard iPhone).
- **JSON** : le format texte utilisé pour enregistrer les données.
- **Test automatique** : un petit programme qui vérifie qu'une fonction donne le résultat attendu.
- **Instantané** (snapshot) : une photo des résultats, enregistrée, à laquelle on compare les suivants.
- **Remanier** (refactoring) : réorganiser le code sans changer ce qu'il fait.


## Le menu ⚙️ Réglages (depuis tda-v47)

- **Accueil à tuiles**, l'essentiel en haut : 🔔 Rappels et notifications · 🕒 Moments de vie · 🔒 Code et confidentialité · 💾 Sauvegarde · 🌙 Suivi du cycle · 🛠 Développement (pointillés, tests seulement). Chaque tuile montre un **résumé** (ex. « 🔒 Code activé · empreinte », « ⚠️ Aucune sauvegarde »), recalculé à chaque retour à l'accueil (`afficherResumes()` dans `ecran-reglages.js`).
- Toucher une tuile ouvre sa **page** (`<section class="page-reglages" data-page="…" data-titre="…">` dans `index.html`) ; « ← Réglages » ou la touche retour du téléphone ramène à l'accueil. Chaque page a sa fonction d'affichage dans `PAGES` (`ecran-reglages.js`) ; un autre fichier peut ajouter la sienne avec `TDA.ecranReglages.ajouterPage(nom, afficher)`.
- **Tout s'applique tout de suite** : plus de bouton « Enregistrer / Annuler », seulement « Fermer ». Les champs texte et heure des moments sont enregistrés quand on quitte le champ (évènement `change`).
- **Ajouter un réglage** : le mettre dans la page qui lui correspond ; s'il est important, le faire apparaître dans le résumé de la tuile.
- **Page 🛠 Développement** (`js/ecran-developpement.js`) : diagnostic des rappels (dernière vérification, rappels des tâches dans le programme et notifications à part en attente sur Android, notification de test), délai de retour de la tâche du moment après un rappel (`reglages.retourRappel`), données d'essai (tâche « Test » à échéance dans 2 min, tâches d'exemple), infos techniques (version, réglages, début du programme de la notification « tâche du moment »). Cachée par `TDA.config.DEVELOPPEMENT = false` ; retrait complet : voir `DEPLOIEMENT.md`.
