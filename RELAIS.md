# Relais — où en est TDA

## 📌 À faire par Max — dès que le PC est joignable (noté le 30/11, 18 h 20)
_Claude : au début de chaque session, vérifier si le PC est joignable ; si oui, rappeler cette liste à Max. Cocher / retirer chaque point une fois fait._
- [x] ~~**Supprimer le projet Supabase « TDA »** (`qcnxjmmcrxrnjnrzcqrn`) : supabase.com → projet TDA → Settings → General → **Delete project**. Il est déjà vidé et en pause ; la suppression efface aussi les fonctions `tda-rappels` / `tda-envoi`.~~ ✅ fait par Max (confirmé le 02/12).
- [x] ~~**Supprimer `CLES-PRIVEES-NE-PAS-PUBLIER.txt`** du dossier local `C:\Users\Maxim\Documents\Projets\TDA - Tout Dans lAgenda` (clé VAPID devenue inutile).~~ ✅ fait (02/12).
- [x] ~~**AVANT le point suivant** : si quelqu'un (toi, les psychologues, des testeurs) a encore des tâches dans l'ancienne version web, lui demander de faire ⚙️ → 💾 Sauvegarder depuis cette version, puis 📂 Restaurer dans l'APK. Après le réglage ci-dessous, l'ancienne version web ne s'ouvre plus.~~ ✅ fait (02/12).
- [x] ~~**GitHub Pages** : dépôt → Settings → Pages → Build and deployment → Source : **« GitHub Actions »** (sinon GitHub publie encore tout le dépôt, appli comprise). Puis vérifier que <https://madix-sanzeu.github.io/Tout-Dans-L-Agenda/> affiche « la version web n'existe plus ».~~ ✅ fait (02/12).
- [x] ~~APK tda-v36 (Capacitor 8)~~ testée par Max le 01/12 : installation, widget, verrou, sauvegarde / restauration, haut et bas de l'écran ✅ ; **❌ aucune notification** (tâche « Test » dans 3 min, appli fermée ou ouverte).
- [x] ~~APK tda-v37~~ (plugin 8.2.1) testée le 01/12 : **notification de test ✅**, mais **tâches « Test » dans 3 min et 15 min ❌** ; mode économie d'énergie et « sans restriction » : aucun changement ; les autres applis notifient normalement.
- [x] ~~APK tda-v38~~ ✅ 01/12 (23 h 33) : 160 rappels en attente, « à la minute près : oui », un **rappel choisi dans 5 min sonne bien**. Trouvé par Max : rien ne sonnait **à l'heure de l'échéance** (voir journal).
- [x] ~~APK tda-v39~~ ✅ 02/12 : « C'est l'heure ! » reçu pour une échéance dans 3 min (appli fermée) ; « Dans 1 h » reçu pour une échéance dans 1 h 05 (« Dans 15 min » et « C'est l'heure ! » de ce test : pas encore confirmés).
- [x] ~~APK tda-v41~~ ✅ 02/12 : validée par Max — rappels (dont « C'est l'heure ! »), notification de test, **icône de la barre du haut et logo dans la notification** OK avec le plugin **8.3.1**.
- [x] ~~**Signaler à Learnhavior** : ajout de la notification « à l'heure de l'échéance » (Sarah avait demandé 1 h puis 15 min avant, question 10).~~ ✅ fait (02/12).
- [x] ~~**Tester l'APK tda-v43** (APK 1.43) sur le Xiaomi — **tâche en cours + notification fixe « tâche du moment »** : 1) appli ouverte avec des tâches → une notification fixe « 🎯 titre — C'est la tâche du moment » apparaît, impossible à balayer, et reste **en haut** (à vérifier sur MIUI) ; 2) « ▶️ Je commence » sur la carte « Maintenant » → étiquette « ▶️ En cours », notification « ▶️ titre » avec seulement « ✅ C'est fait » ; 3) appli fermée, bouton « ✅ C'est fait » de la notification → l'appli s'ouvre, la tâche est cochée, la notification passe à la tâche suivante ; 4) bouton « ▶️ Je commence » sous un **rappel** (ex. « Dans 15 min ») ; 5) ⚙️ → « Widget et notifications » : couper l'option (la notification disparaît) et masquer le titre (« ▶️ Une tâche en cours ») ; 6) la notification ne doit **pas re-sonner** à chaque changement (seulement à sa première apparition).~~ Testée par Max le 02/12 (19 h) : boutons ✅, « Je commence » / « En cours » / « Pause » ✅ ; **❌ la notification se balaie** (règle d'Android 14+, voir chantier 🔔 n° 3) ; demandes : une seule case pour les noms (widget + notification), visibles par défaut → **tda-v44** ; mise à jour appli fermée et boutons **sans ouvrir l'appli** → chantier 🔔 n° 3.
- [ ] **Tester l'APK tda-v44** (APK 1.44) : ⚙️ → « Widget et notifications » : une seule case « Afficher le nom des tâches (widget et notification) », **cochée par défaut** ; la décocher masque les noms sur le widget **et** dans la notification « tâche du moment ». (Si tu l'avais décochée avant, elle reste décochée.)
- [ ] **Ajouter dans l'Excel de Learnhavior** la question sur la tâche en cours (voir « À valider avec Learnhavior »).
- ℹ️ **Contrôle mensuel du code : automatique** (tâche programmée « Contrôle mensuel du code TDA », le 1er de chaque mois vers 10 h 45, premier passage le 01/12). Résumé envoyé sur le téléphone ; rien à faire sauf si ⚠️.
- [x] ~~Tester l'APK tda-v33~~ ✅ 30/11 : rappels, sauvegarde, widget, verrou, version OK. Seul défaut : le bouton « Réactiver les rappels » ne faisait rien après un refus → corrigé en **tda-v34**.
- [x] ~~Tester tda-v34~~ ✅ 30/11 (18 h 45) : le bouton « Réactiver les rappels » ouvre bien les réglages de notifications, validé par Max.

_**02/12 (19 h 20)** : chantier 🔔 n° 3 : **plan en 5 points présenté à Max**, à lancer dans une **nouvelle session** (une phase = une session). Choix de Max pour le balayage : la notification revient **après 10 s par défaut** (d'abord 30 s, ramené à 10 s à 19 h 21), délai réglable dans ⚙️ (tout de suite / 10 s / 30 s / à la prochaine tâche ; le choix « 30 s » est gardé sur proposition de Claude). Question ajoutée pour Learnhavior (balayages répétés). **Prochaine session : coder le chantier 🔔 n° 3** (voir la section 🔔)._
_**02/12 (19 h 15)** : **tda-v44** (APK 1.44), demande de Max après son test de la v43 : la case du widget sert aussi à la notification « tâche du moment » (« Afficher le nom des tâches (widget et notification) ») et les noms sont **visibles par défaut** (`widgetTitres !== false` ; l'ancienne case `enCoursTitre` est retirée). ⚠️ Contredit la réponse de Sarah (question 22 : « il faut ouvrir l'appli pour voir la tâche ») → **à signaler à Learnhavior**. Les rappels (canal « Rappels ») sonnent toujours chacun : seule la notification fixe ne re-sonne pas à chaque mise à jour. Tests 9/9 ✅, écran 29 étapes ✅ (seul le bloc des réglages et la version changent). **Plan du chantier 🔔 n° 3 proposé à Max** (notification qui revient si on la balaie, mise à jour appli fermée pour la notification et le widget, boutons sans ouvrir l'appli) : en attente de son accord._
_**02/12 (soir)** : ✅ **tâche en cours + notification fixe « tâche du moment »** (`tda-v43`, APK 1.43, demande de Max ; point 🔔 n° 2). Choix de Max : la notification montre la tâche **en cours** si « ▶️ Je commence » a été appuyé, **sinon la première tâche de « Maintenant »** automatiquement ; boutons **▶️ Je commence** et **✅ C'est fait** sur cette notification (et sur chaque rappel) ; **titre visible par défaut**, masquable dans ⚙️ (section renommée « Widget et notifications », à côté de l'option du widget) ; option activée par défaut, désactivable. Code : `commenceeLe` sur la tâche, `TDA.priorite.estEnCours()` / `enCoursEnTete()` (la tâche en cours passe en tête de « Maintenant », même d'un autre moment), boutons « ▶️ Je commence » / « ⏸ Pause » sur la carte ; `natif.js` : `majEnCours()` (numéro réservé 2, canal `en-cours`, `ongoing`), `registerActionTypes`, `ecouterActions()` ; textes dans `TDA.config.EN_COURS`. Une seule tâche en cours à la fois ; « C'est fait », « Pas maintenant » et « Pause » la sortent de l'état en cours. Tests : nouveau cas précis (9/9 ✅) ; écran : 2 étapes ajoutées (« je commence », « pause », 29 étapes ✅), différences relues (bouton, réglages, numéro de version, bandeau décalé par l'attente de 5 s). ESLint non lancé dans la session (paquets indisponibles) → vérifié par GitHub Actions. ⚠️ **Limites** : Android range lui-même les notifications (1ʳᵉ place probable, pas garantie ; le point 🔔 n° 1 « catégorie rappel / alarme » reste à essayer) ; appli fermée, la notification n'est recalculée qu'à la prochaine ouverture ; appuyer sur un bouton de notification **ouvre l'appli** (fonctionnement du plugin). **À tester par Max** (liste en haut)._
_**02/12 (fin)** : ✅ **rangements du contrôle mensuel faits** (`tda-v42`, APK 1.42, demande de Max), 3 commits, **comportement identique** (instantanés des calculs et de l'écran inchangés, hors numéro de version) : 1) nombres en dur → `config.js` (`AGENDA.WIDGET_TITRE_MAX`, `DECOUPER_DES_MINUTES`, `BANDEAU_DUREE_MS`, `PROPOSER_SAUVEGARDE_APRES_MS`) ; 2) fonctions longues découpées (`agenda.html` → `joursDeLaPeriode` / `htmlSemaine` / `htmlMois` ; `enregistrerFormulaire` → `lireFormulaire` ; `rappels.aVenir` → `ajouterAvant` / `ajouterALHeure` / `ajouterRecurrentes` ; `cycle.phaseDuJour` → `cyclePasse` / `cycleEnCours` / `phaseFuture` ; `cycle.questionsDues` → `questionRegles` / `questionFin` / `questionsPhases` ; `recurrence.suivanteSansFin` → `suivanteJoursPrecis` / `suivanteParJours` / `suivanteParMois`) : plus aucune fonction > 40 lignes ; 3) 33 exports inutiles retirés (fonctions utilisées seulement dans leur propre fichier ; aucun code mort). **ESLint : 2 avertissements** (était 4) → nouvelle référence dans `AGENTS.md`. Rien à tester de particulier : l'appli doit être exactement comme la v41._
_**02/12 (suite)** : ✅ **tda-v41 validée par Max** (APK 1.41) : tout fonctionne, icônes comprises, avec le plugin de notifications **8.3.1** → la 8.3 n'était pas en cause le 01/12. Capacitor 8 et outils à jour : terminé. Reste du contrôle mensuel : 5 fonctions longues, quelques nombres en dur, exports inutiles._
_**02/12** : tda-v39 ✅ validée par Max (« C'est l'heure ! » reçu). **tda-v40** (APK 1.40) : **icônes des notifications** (demande de Max) — petite icône de la barre du haut = **silhouette blanche du galet avec le τ découpé** (Android l'affiche toujours d'une seule couleur), remplace la coche ; **logo en couleur** dans chaque notification (`largeIcon: 'ic_notif_logo'` dans `natif.js`). Images dans `android-ressources/notification/`, fabriquées par `logo/fabriquer-icones-notification.py` (à relancer si le logo change, ex. passage au vert). **tda-v41** (APK 1.41) : plugin de notifications **8.3.1** (version exacte), à la demande de Max qui teste directement. **À tester** (liste « À faire par Max »)._
_**01/12 (nuit, fin)** : ✅ **cause trouvée par Max** : les notifications marchaient (tda-v38 : 160 rappels en attente, heure exacte OK, rappel choisi reçu). Depuis tda-v21, une tâche avec **échéance** prévenait seulement **1 h et 15 min avant**, **rien à l'heure même** → une échéance « dans 3 min » ou « dans 15 min » ne sonnait jamais (rappels « avant » déjà passés). **Ce n'était pas une régression de Capacitor 8.** **tda-v39** (APK 1.39) : nouvelle notification **« ⏰ titre — C'est l'heure ! » à l'heure de l'échéance** (`RAPPEL_A_L_ECHEANCE` dans `config.js`, champ `aLHeure` dans `TDA.rappels.aVenir()`, aussi pour chaque date des récurrentes ; pas de doublon si le rappel choisi tombe pile à l'échéance). Choix de Max : un rappel « avant » déjà passé à la création **saute** (pas d'envoi immédiat). Nouveau test + instantané (identique hors ajouts « à l'heure », vérifié). ℹ️ Le plugin de notifications reste **fixé en 8.2.1** : la 8.3 n'était probablement pas en cause, mais on n'y repasse qu'après un essai dédié. ⚙️ garde la ligne « 📋 Rappels en attente » (utile pour les prochains soucis)._
_**01/12 (nuit, suite)** : tda-v37 : la notification de test (envoyée seule, dans 10 s) marche, les rappels des tâches non. Simulation dans Chrome avec un faux Android : l'appli envoie bien le bon rappel (bonne heure, bon format) → le problème est **côté Android** : soit la programmation du **paquet complet** des rappels est refusée, soit les rappels sont **acceptés mais pas à l'heure exacte**. Économie d'énergie écartée par Max. **tda-v38** (APK 1.38) : ⚙️ affiche ce qu'Android a réellement **en attente** (nombre, prochain rappel, « à la minute près » oui / non) pour trancher. ⚠️ Rappel : la **tda-v35** (chantier 🧹) n'a jamais été testée sur le Xiaomi : le problème peut aussi venir du rangement du code, pas seulement de Capacitor 8._
_**01/12 (nuit)** : ⚠️ **tda-v36 : plus aucune notification** sur le Xiaomi (le reste ✅). Cause probable : le plugin `@capacitor/local-notifications` **8.3** (fortement réécrit : nouvelle gestion des alarmes exactes avec `isExactNotification`, erreurs « OS-PLUG-LNOT-… »). Correction **tda-v37** (APK 1.37) : plugin **fixé en 8.2.1** dans `package.json` (version exacte, sans `^`, pour qu'il ne remonte pas tout seul) ; `natif.js` note maintenant la **raison de l'erreur** dans ⚙️ « Dernière vérification » (aussi lors des modifications de tâches, plus seulement au démarrage). **À tester par Max.** Si la 8.2.1 marche : ne passer à la 8.3+ qu'après un essai dédié (piste : notre manifeste déclare `SCHEDULE_EXACT_ALARM` seulement jusqu'à Android 12 + `USE_EXACT_ALARM`, la 8.3 attend peut-être `SCHEDULE_EXACT_ALARM` sans limite)._
_**01/12 (soir)** : ✅ **outils mis à jour** (demande de Max) : actions GitHub (`checkout` v6, `setup-node` v6, `setup-java` v5, `cache` v5, `upload-artifact` v6, `upload-pages-artifact` v4) → plus d'avertissement Node 20 ; **ESLint 10** (toujours 4 avertissements, aucune nouvelle remarque) ; **Capacitor 8** (`tda-v36`, **APK 1.36**, plugins filesystem 8.1.6 / local-notifications 8.3.1 / share 8.0.3, Gradle 8.14.3, SDK 36, signature `73b12cf5…` ✅, plus aucun avertissement « deprecated »). `android.yml` : numéro de version écrit pour les deux écritures de Gradle + garde-fou. Tests et écran identiques (seul le numéro de version change). Un raté ponctuel de publication (HTTP 403) sur l'APK 1.34 → noté dans les pièges d'`AGENTS.md`. **À tester par Max sur le Xiaomi** (liste « À faire par Max »). Restent du contrôle mensuel : 5 fonctions longues, quelques nombres en dur, exports inutiles._
_**01/12 (suite)** : **mises à jour des outils vérifiées (rien de modifié)**. **Faciles, sans risque** (aucun changement de réglage, Node 24, pas de serveur GitHub perso) : `checkout@v4→v6`, `setup-node@v4→v6` (seul changement : cache automatique npm, non utilisé ici), `setup-java@v4→v5` (v6 existe aussi ; `temurin` inchangé), `cache@v4→v5`, `upload-artifact@v4→v6`, `upload-pages-artifact@v3→v4` (n'envoie plus les fichiers cachés « .xxx » : aucun dans `site/`), `configure-pages@v5` et `deploy-pages@v4` déjà à jour. **ESLint 9→10** (v9 en fin de vie depuis le 06/08/2026) : faisable, `eslint.config.js` compatible ; 3 nouvelles règles (`no-unassigned-vars`, `no-useless-assignment`, `preserve-caught-error`) peuvent ajouter des remarques → corriger s'il y en a ; `globals@15→16`. **Capacitor 7→8 : à NE PAS faire avec le reste** (chantier à part, APK à retester sur le Xiaomi) : Android 14+ cible (SDK 36, bords de l'écran « edge-to-edge »), nouvelle syntaxe Gradle (`versionCode = 1`) qui casserait le `sed` de `android.yml`, avertissement `downloadFile` du plugin filesystem seulement levé en v8._
_**01/12** : contrôle mensuel du code ⚠️ (léger) — tests ✅ (7/7) et écran ✅ (27 étapes) ; ESLint = 4 avertissements (référence) ; aucun fichier > 500 lignes ; carte de `GUIDE.md` exacte ; aucun appel réseau dans `js/`. Le passage du lundi n'a pas encore eu lieu (1er le 07/12). **Corrections proposées** : 1) GitHub Actions → passer `checkout`, `setup-node`, `cache`, `setup-java`, `upload-artifact` en **v5** (Node 20 obsolète) et ESLint 9 → 10 ; 2) fonctions > 40 lignes : `agenda.html` (60), `enregistrerFormulaire` (48), `phaseDuJour` (46), `questionsDues` (44), `suivanteSansFin` (43) ; 3) nombres en dur → `config.js` : longueur des titres 60 (2× dans `agenda.js`), seuil « découper » 60 min (2× dans `ecran-formulaire.js`), délais 3000 / 5000 ms ; 4) exports jamais utilisés ailleurs : `moments.plageActive`, `natif.planifierMaintenant` et ~30 fonctions des `ecran-…` (à garder privées). Rappel : « pages build and deployment » tourne encore → GitHub Pages pas encore passé sur « GitHub Actions »._
_**30/11 (19 h 15)** : ✅ **chantier 🧹 terminé** (`tda-v35`) : tests + ESLint dans GitHub Actions (chaque envoi + chaque lundi), `app.js` découpé en fichiers `ecran-…`, doublons et réglages regroupés, `AGENTS.md` avec la **procédure de vérification régulière** (demande de Max). Comportement identique (instantanés des calculs et de l'écran). **À vérifier sur le Xiaomi** avec la nouvelle APK (rapide : tout doit être comme avant, version « tda-v35 » en bas)._
_**30/11 (18 h 50)** : chantier 🧹 **étape 1 (état des lieux) faite** : liste priorisée dans la section 🧹 (« Résultat de l'état des lieux »), **à valider par Max**. Prochaine session : étape 2 (tests + ESLint). PC non joignable pendant cette session (liste « À faire par Max » non rappelée)._
_**30/11 (18 h 40)** : APK tda-v33 validée par Max sur le Xiaomi (rappels, sauvegarde, widget, verrou, version). **tda-v34** : « 🔔 Réactiver les rappels » ouvre la page Notifications de TDA dans les réglages quand Android ne redemande plus l'autorisation (nouvel outil Java `ReglagesPlugin.java` → `ReglagesTDA.ouvrirNotifications()`, appelé par `TDA.natif.reactiver()`). Java compilé hors Android, parcours testé en simulation. ✅ Validé sur le Xiaomi par Max (18 h 45)._
_**30/11 (18 h 30)** : ✅ **partie web retirée** (`tda-v33`, voir « Retrait de la partie web — fait » plus bas) : plus de `sw.js`, `manifest.json`, `js/push.js`, `supabase/`, icônes PNG de la PWA ; calcul des rappels déplacé dans `TDA.rappels.aVenir()` (résultat identique à l'ancien, vérifié) ; version affichée « Version 1.N · tda-v33 » ; site public = pages fixes seulement (`pages.yml`). Testé dans Chrome sans écran (mode navigateur + Android simulé : rappels programmés, garde-fou, réactivation, test). **À vérifier sur le Xiaomi** avec la nouvelle APK. ⚠️ **Actions pour Max** : GitHub Pages → Source « GitHub Actions » ; supprimer le projet Supabase « TDA » (déjà vidé et en pause) puis `CLES-PRIVEES-NE-PAS-PUBLIER.txt`._
_**30/11 (18 h)** : ajout du chantier **🧹 Optimisation et propreté du code** (plan en 5 points + sites de référence, voir plus bas), placé **n° 2** dans l'ordre de travail._
_**30/11 (17 h 50)** : ✅ **APK 1.26 validée** : widget en 4 × 3 sur le Xiaomi **après un redémarrage du téléphone** (MIUI gardait l'ancienne taille en mémoire) → à dire aux testeurs / dans l'aide._
_**30/11 (17 h 45)** : APK 1.25 ✅ (carte « 🎯 À faire » OK) mais le widget se posait en **3 × 3 sur le Xiaomi** (le lanceur MIUI ignore `targetCellWidth` et se fie à `minWidth`) → **`minWidth` 250 → 320 dp** (**APK 1.26**). À vérifier : retirer puis reposer le widget. Si toujours 3 × 3 : l'agrandir à la main (appui long → poignées) ; MIUI peut aussi garder l'ancienne taille en mémoire jusqu'au redémarrage du téléphone._
_**30/11 (15 h)** : widget — **carte « 🎯 À faire » ajoutée en premier** (`tda-v31`, **APK 1.25**) : les 4 premières tâches du moment **dans l'ordre de priorité de l'appli** (même ordre que « Maintenant » et la liste), numérotées 1, 2, 3… avec la case ①②③④ ; titre si l'option est cochée, sinon le nom de la case (« Urgent et important »…) ; « 🎉 Rien maintenant » si vide. Réglage `AGENDA.WIDGET_PRIORITES`. Testé (ordre identique à l'appli, Java compilé hors Android). **À vérifier sur le Xiaomi**. APK 1.24 (cartes par jour, 4 × 3) ✅ validée par Max._
_**30/11 (14 h 50)** : **widget plus ludique** (`tda-v30`, **APK 1.24**) : **4 × 3 par défaut** (y compris Android < 12 : minWidth 250dp / minHeight 180dp) ; en-tête avec pastille « 👉 3 à faire » / « 🎉 Tout est calme » ; **une carte par jour** (aujourd'hui encadrée de vert) ; chaque tâche = une étiquette vert pastel avec icône du type (📅 échéance, 🔔 rappel, 🔁 récurrente) + heure, titre en dessous si l'option est cochée ; 3 tâches visibles par jour puis « + N autres » ; jour vide = « 🌿 Libre ! ». Couleurs vertes provisoires (sans orange ni jaune). Java compilé et essayé hors Android. **À vérifier sur le Xiaomi** (retirer puis reposer le widget)._
_**30/11 (14 h 30)** : **widget = agenda des 3 prochains jours** (`tda-v29`, **APK 1.23**, signature `73b12cf5…`) : une colonne par jour (Aujourd'hui / Demain / « mer. 2 »), l'heure puis le titre (si l'option des noms est cochée), 4 tâches max par jour, « — » si rien ; taille conseillée **4 × 3**. Réglages `AGENDA.WIDGET_JOURS` / `WIDGET_MAX_PAR_JOUR` dans `js/config.js`. Testé : liste envoyée par l'appli (Chrome) + code Java compilé et essayé hors Android. **À vérifier sur le Xiaomi** (retirer puis reposer le widget, l'agrandir en 4 × 3 si les colonnes sont serrées). ℹ️ Cette fiche (version du projet Claude, refondue le 30/11 à 0 h 30) est désormais aussi celle du dépôt GitHub (`RELAIS.md`)._
_**30/11 (13 h)** : ajout d'une 4ᵉ option de partage — **page web de lecture seule, sans serveur** (voir « Partage en lecture seule »). Prochaine étape sur ce sujet : **comparer les options de partage** avant de choisir._
_**30/11 (0 h 30) — refonte de la fiche** : plus aucun serveur, plus de version web de l'appli (voir la section 🔒 juste en dessous, qui **prime** sur tout le reste). Les passages sur l'ancienne version web (PWA, push web, incidents Chrome/MIUI) ont été retirés de cette fiche : ils restent dans l'historique Git._
_**30/11 (0 h)** : APK 1.22 validée sur le Xiaomi (widget agenda, cycle, onglet Agenda) ; cycle à perfectionner plus tard._
_**29/11** : `tda-v21` → `tda-v28` (report au choix, rappels 1 h / 15 min avant, tutoiement, widget, verrou par code + empreinte, onglet Agenda, suivi du cycle). Réponses de Sarah au questionnaire._
_**28/11** : premier retour de Learnhavior (prix, vert pastel, aucune mention TDA/TDAH, Agenda + cycle, voix, partage)._

## 🔒 Décisions du 30/11 — confidentialité, sauvegarde, plus de serveur (PRIME sur le reste)

### Principe : tout reste sur le téléphone
- **Aucun serveur, aucun compte.** La phase 3 « comptes + sauvegarde en ligne chiffrée » est **abandonnée** (trop de contraintes RGPD : responsable de traitement, données de santé, hébergement HDS possible, suppression de compte exigée par Apple, coûts).
- **Plus de version web de l'appli** : uniquement les applis Android / iPhone (Capacitor). Seules restent possibles des **pages fixes sans données** (confidentialité, mentions légales, éventuel lecteur de partage).
- But RGPD : rester dans l'**exemption domestique** décrite par la CNIL (recommandations « applications mobiles », sept. 2024, mises à jour avril 2025, section 3.3) : données traitées uniquement sur l'appareil, sous le contrôle de la personne, sans service à distance → le RGPD ne s'applique en principe pas, y compris pour une appli de santé (cycle). L'éditeur ne reçoit jamais rien.
- **Ce qui ferait perdre l'exemption** (à ne jamais ajouter) : un serveur qui reçoit des données (dont l'ancien serveur Supabase des notifications), un outil de statistiques ou de rapports de plantage (Firebase Analytics, Crashlytics, Sentry…), de la publicité.
- ⚖️ Analyse de Claude, pas d'un juriste : faire relire avant les stores (juriste ou question à la CNIL).

### Sauvegarde (décidée)
1. **Sauvegarde locale quotidienne** (sur le téléphone).
2. **Sauvegarde automatique chiffrée vers un dossier choisi par la personne**, via le sélecteur de fichiers du système (Android : Storage Access Framework ; iPhone : app Fichiers). Le dossier peut être géré par un service de stockage en ligne (Drive, OneDrive, iCloud, Dropbox…) **si le service apparaît dans le sélecteur et accepte l'écriture automatique** → à tester sur le Xiaomi (Google Drive peut refuser l'accès permanent à un dossier ; repli : dossier du téléphone synchronisé par l'appli du service). Sur iPhone, sauvegarde à l'ouverture de l'appli (pas de tâche fiable appli fermée).
3. Le service en ligne est choisi et géré par la personne : responsabilité de ce fournisseur, comme les contacts sauvegardés chez Google / Apple (exemple donné par la CNIL). Nous ne recevons rien.
4. Le menu Partager (envoi manuel par mail, Drive…) reste disponible.
5. **Sauvegarde automatique d'Android** (sur le compte Google de la personne, chiffrée par Google) : filet de sécurité gratuit ; à tester (prend-elle bien les données de la vue web ?) et à mentionner dans `confidentialite.html`.

### Bonnes pratiques retenues (toutes)
- **Chiffrement solide du fichier** : mot de passe de sauvegarde → clé (PBKDF2 ou mieux, beaucoup d'itérations, sel aléatoire) → AES-GCM (WebCrypto). Sans le mot de passe, fichier illisible, y compris pour Google / Apple / Microsoft. Le mot de passe n'est jamais stocké en clair et ne peut pas être récupéré par nous. Code de chiffrement dans un fichier à part (ex. `js/chiffrement.js`), réutilisable par le lecteur de partage.
- **Code de récupération** (choix de Sarah, question 15) : piste technique = la clé des données est chiffrée deux fois, par le mot de passe ET par un code de récupération à noter / imprimer (kit de secours). Avertissement clair : mot de passe + code perdus = sauvegarde illisible.
- **Données du cycle incluses dans la sauvegarde** une fois le chiffrement en place (répond à la question n° 10), avec le consentement déjà donné à l'activation.
- **Nom de fichier neutre** (ex. `sauvegarde-2026-11-30.chiffre`), jamais « cycle », « règles », ni pathologie.
- **Consentement explicite du cycle conservé** (fenêtre actuelle), même si l'exemption ne l'exige plus.
- **Transparence** : réécrire `confidentialite.html` (tout reste sur le téléphone ; dossier de sauvegarde choisi par la personne ; sauvegarde Android ; voix : la dictée Android peut passer par Google ; aucun outil de statistiques ; achats gérés par Apple / Google ; hébergeur des pages fixes qui enregistre les visites ; plus aucune mention TDA/TDAH). Mentions légales toujours obligatoires.
- **Fiches des stores** : « aucune donnée collectée » (Google Play : sécurité des données ; Apple : étiquettes de confidentialité).
- **Retours et plantages : uniquement par les avis des stores** (décision de Max, 30/11). Le dire clairement aux utilisateurs (aide + confidentialité). À écrire aussi : Google Play et Apple transmettent d'eux-mêmes des rapports de plantage anonymisés à l'éditeur pour les personnes qui ont accepté de partager leurs diagnostics (Android vitals, Xcode Organizer) → traitement de Google / Apple, à mentionner par transparence.
- Le lien « Donner mon avis » vers les issues GitHub est à remplacer par un lien vers la fiche store (ou à retirer).

### Partage en lecture seule (facultatif) — options à comparer
- Principe de Max : la personne partage **son dossier de sauvegarde** (dans son service en ligne) et **un mot de passe** à un proche, qui lit les tâches en lecture seule. Nous n'avons jamais la main sur les données.
- **RGPD** : partage décidé et fait par la personne, à des fins personnelles → activité personnelle / domestique (RGPD art. 2.2.c, considérant 18) ; la CNIL cite le partage d'égal à égal sans serveur central parmi les cas couverts. L'éditeur n'est pas responsable de ce partage. Exception : si le destinataire est un **professionnel** (ex. psychologue en séance), c'est lui qui devient responsable de ce qu'il conserve.
- **Bonnes pratiques (fiche explicative, quelle que soit l'option)** :
  - Ne **jamais** donner l'identifiant / mot de passe de son compte Drive, iCloud… : partager **seulement le dossier**, en **lecture seule** (option du service).
  - **Mot de passe de partage distinct** du mot de passe de sauvegarde, et **fichier de partage distinct** (sous-dossier dédié) qui ne contient que ce que la personne choisit : tâches oui, **cycle non par défaut**, titres masquables.
  - Révoquer = arrêter le partage du dossier + changer le mot de passe de partage. Ce qui a été lu ou copié avant ne peut pas être repris : le dire.
- **Options pour que le proche lise le fichier** :
  - (a) Le proche **installe l'appli** (payante, 1,99 €) et utilise « Ouvrir l'agenda d'un proche » (lecture seule).
  - (b) **Mode « lecteur » gratuit** dans l'appli, fonctions complètes débloquées par achat intégré.
  - (c) L'appli dépose en plus un **PDF / fichier d'agenda (.ics)** lisible partout → simple, mais **non chiffré** dans le service en ligne (jamais le cycle).
  - **(d) Page web de lecture seule, sans serveur (ajoutée le 30/11)** :
    - Fonctionnement : page fixe (GitHub Pages ou futur nom de domaine, à côté de `confidentialite.html`) ; le proche choisit le fichier partagé (« Ouvrir un fichier » : sur téléphone, le sélecteur montre souvent Drive / iCloud / OneDrive), tape le mot de passe de partage ; **le navigateur déchiffre sur place** (même WebCrypto que l'appli) et affiche l'agenda en lecture seule. Rien n'est envoyé ; rien n'est gardé à la fermeture.
    - Avantages : **gratuit pour le proche**, aucune installation, réutilise le code de déchiffrement (et une partie de l'affichage de l'Agenda) ; RGPD inchangé (données jamais reçues).
    - Limites : pas de mise à jour automatique (rouvrir le dernier fichier) ; l'hébergeur enregistre les adresses IP des visiteurs (sa responsabilité, à mentionner dans `confidentialite.html`).
    - Sécurité obligatoire : double authentification sur le compte GitHub ; **aucun script extérieur** ; règle de sécurité du navigateur (CSP, ex. `connect-src 'none'`) qui **interdit à la page d'envoyer quoi que ce soit** ; option : publier l'empreinte des fichiers pour vérification.
    - Compatible avec le retrait de la version web de l'appli : seulement 3 pages fixes en ligne (confidentialité, mentions légales, lecteur), sans aucune donnée.
- **À faire : comparaison des meilleures options de partage** (demande de Max, 30/11) — tableau comparatif (a) / (b) / (c) / (d) : coût pour le proche, simplicité (public visé), sécurité, RGPD, effort de code, mise à jour des données, compatibilité stores (Apple : achat intégré pour (b)). Puis choix avec Learnhavior.

### ✅ Retrait de la partie web — fait le 30/11 (`tda-v33`), avec l'accord de Max
- **Supprimé** : `sw.js`, `manifest.json`, `js/push.js`, `icone-192.png`, `icone-512.png`, dossier `supabase/`, `TDA.config.PUSH` (clés publiques Supabase / VAPID), bloc « J'accepte et j'active » / « Désactiver et effacer mes données du serveur », bloc notifications du navigateur, balises PWA de `index.html`, sections « version web » et « iPhone (Safari) » de `aide.html`, partage web (`navigator.share`) de la sauvegarde.
- **Gardé (utile à l'APK)** : bandeau « ⚠️ Tes rappels sont coupés » + bouton de réactivation (c'est aussi le garde-fou Android, ex. première ouverture), bouton « 🔔 Notification de test » (Android, dans 10 s), « Dernière vérification » dans ⚙️, rappels à la minute près.
- **Déplacé** : la liste des rappels à programmer → `TDA.rappels.aVenir()` (`js/rappels.js`) ; `VERSION` → `js/config.js` (+ `VERSION_APK` écrit par `android.yml`) ; réglages `RECURRENCE.A_L_AVANCE_NOMBRE` / `A_L_AVANCE_JOURS` (ex-`PUSH_NOMBRE` / `PUSH_JOURS`). Ancienne donnée `tda.push` effacée au démarrage ; nouvelle `tda.verifRappels`.
- **Site public** : `.github/workflows/pages.yml` ne publie que `pages/index.html` (« la version web n'existe plus » + lien APK), `pages/sw.js` (efface l'ancienne version web chez ceux qui l'avaient ; à supprimer dans quelques mois), `confidentialite.html`, `mentions-legales.html`. ⚠️ **Max : GitHub → Settings → Pages → Source : « GitHub Actions »** (sinon GitHub publie encore tout le dépôt).
- **Pages mises à jour** : `aide.html` (APK seulement), `confidentialite.html` et `mentions-legales.html` (plus de serveur ; GitHub Pages ; rapports de plantage Google) — la réécriture complète (vouvoiement, mentions TDA/TDAH) reste au chantier n° 3. `README`, `GUIDE.md`, `DEPLOIEMENT.md`, `CLAUDE.md` réécrits.
- **Supabase (projet « TDA » `qcnxjmmcrxrnjnrzcqrn`)** : ✅ **nettoyé et mis en pause le 30/11 (18 h 20)** avec l'accord de Max : planificateur arrêté, tables `appareils` / `rappels` (vides) supprimées, fonction de vérification et secret supprimés. Les 2 fonctions `tda-rappels` / `tda-envoi` ne peuvent pas être supprimées depuis la session : à supprimer par Max dans le tableau de bord, ou supprimer tout le projet (**Settings → General → Delete project**). Ensuite : supprimer `CLES-PRIVEES-NE-PAS-PUBLIER.txt` du dossier local.
- **À vérifier sur le Xiaomi** (nouvelle APK) : rappels appli fermée, notification de test, garde-fou, sauvegarde, widget, verrou, version affichée en bas.

## ✅ 🧹 Optimisation et propreté du code — fait le 30/11 (`tda-v35`)
_Demande de Max : un code propre, sans « code spaghetti », qu'un humain comme une IA reprend facilement. Aucune nouvelle fonction : comportement identique, vérifié par les instantanés._

1. ✅ **État des lieux** : 3 922 lignes de JS ; `app.js` = 1 578 lignes (40 %) et 8 métiers ; fonctions longues ; doublons (`proteger` en 2 versions, « un jour en ms » ×7) ; réglages en dur ; `rappels.js` qui commandait l'écran. Java sain.
2. ✅ **Filet de sécurité** : `tests/calculs.test.js` (cas vérifiés à la main + instantané de centaines de calculs : priorités, rappels, récurrences, moments, cycle, agenda, widget, modèles) ; `tests/ecran.js` (l'appli dans Chrome sans écran, date figée, parcours de 27 étapes comparé au HTML enregistré) ; **ESLint** ; `.github/workflows/verification.yml` à chaque envoi **et chaque lundi**. Prettier volontairement pas mis : il reformaterait tous les fichiers d'un coup (alignements des commentaires) pour peu de gain.
3. ✅ **Règles d'écriture** : dans `AGENTS.md` (un fichier = un rôle, calculs sans écran, réglages dans `config.js`, pas de doublon, fonctions courtes, noms explicites, pas de remaniement sans tests).
4. ✅ **Nettoyage, un commit par étape** :
   - `js/outils.js` : durées en ms, `proteger`, jours « AAAA-MM-JJ », heure (l'Agenda protège maintenant aussi les guillemets, sans effet visible).
   - Réglages déplacés dans `config.js` : `HORIZON_HEURE`, `NOUVELLE_PLAGE`, `NOUVEAU_MOMENT`, `RECURRENCE.INTERVALLE_MAX`, `CYCLE.REGLES_MIN / REGLES_MAX` (les bornes du cycle n'étaient plus répétées).
   - `rappels.js` ne touche plus l'écran (`verifierArrives(taches, maintenant, prevenir)`).
   - **`app.js` découpé** : `ecran-commun.js` (état, `$`, bandeau, dates lisibles, `sauverEtAfficher`), `ecran-liste.js`, `ecran-formulaire.js`, `ecran-assistant.js`, `ecran-agenda.js`, `ecran-reglages.js`, `ecran-sauvegarde.js`, `exemples.js` ; `app.js` = démarrage (≈ 70 lignes). Chaque écran branche ses boutons (`brancher()`).
   - Fonctions longues découpées (`afficher`, `ouvrirFormulaire`, `enregistrerFormulaire`, `agenda.html`) ; noms précisés (`exporter` → `sauvegarderDansFichier`, `importer` → `restaurerDepuisFichier` côté écran ; `rappels.verifier` → `verifierArrives`).
   - Code mort retiré (`JOUR_MS` de `modeles.js`, export `TDA.modeles.aujourdhui`).
   - Laissé tel quel : les `style="--c:…"` (couleurs de `config.js` passées au CSS : bonne pratique) ; la séparation logique / écran de `verrou.js` (à faire seulement le jour où on le retouche) ; 4 avertissements de complexité acceptés (listes de cas simples, couvertes par les tests).
5. ✅ **Lisible pour une IA comme pour un humain** : `AGENTS.md` (commandes, règles, pièges connus, **procédure de vérification régulière** : automatique / fin de chantier / mensuelle), `CLAUDE.md` minimal qui y renvoie, `README` avec carte rapide et badge, `GUIDE.md` à jour (carte des fichiers, section 10 bis « tests »).

ℹ️ Noté pour le chantier des couleurs : `NOUVEAU_MOMENT.couleurs` (config.js) contient un **orange** (`#f08c00`), comme les couleurs des étiquettes / moments par défaut → à revoir avec le thème vert.

**Sites de référence** : Clean Code JavaScript (GitHub `ryanmcdermott/clean-code-javascript`) ; Refactoring.Guru (`refactoring.guru/refactoring`, « odeurs de code » et techniques) ; agents.md + « Writing a good AGENTS.md » (`philschmid.de`) ; MDN Web Docs ; ESLint (`eslint.org`).

## 🟢 Premier retour de Learnhavior (28/11)
_Retour encore provisoire (le nom est en pourparlers). Chaque chantier : plan en 5 points avant de commencer._

### 📋 Réponses au questionnaire Excel — Sarah (29/11) ; Benjamine et Violaine : en attente
_Attendre les deux autres avis avant de coder les points où ils pourraient diverger (surtout n° 1)._

| N° | Sujet | Réponse de Sarah | Note de Claude |
|---|---|---|---|
| 1 | Ordre des cases | **À modifier : urgent avant important** | Contredit l'article de référence (Eisenhower : ② important avant ③ urgent seul). Simple à changer (score). Attendre les 2 autres avis ; sinon réglage ? |
| 2 | Seuils d'urgence (3 j ; 2 h à rendre sous 7 j) | D'accord | — |
| 3 | « Nouveau » 48 h | À modifier : une tâche à moins de 3 jours ne doit pas rester « Nouveau » 48 h | Malentendu probable : proposer de **ne plus afficher « Nouveau » quand la tâche est déjà urgente**, et l'expliquer. |
| 4 | Supprimer les ④ ? | **Garder** | Rien à changer. |
| 5 | « Pas maintenant » | Report 1 h / 3 h / 6 h / 24 h | ✅ codé. |
| 6 | Relances | Pas de réponse | Attendre. |
| 7 | Retard sans culpabiliser | Pas de réponse | Attendre. |
| 8 | Découpage en étapes | D'accord + **aide au découpage** des tâches « complexes » | Questions guidées, sans IA en ligne. |
| 9 | Boîte « À trier » | D'accord ; rappel **« Trier ma boîte » tous les 7 jours**, jour au choix | Moteur de récurrence existant. |
| 10 | Affichage 30 min avant | Rappel **1 h puis 15 min avant** | ✅ codé. |
| 11 | Prises oubliées | Les noter dans un **agenda de suivi des prises** (sans culpabiliser) | Lien avec l'onglet Agenda ; local. |
| 12 | Médicament | Une tâche par prise | Rien à changer. |
| 13 | Modèles | Pas de réponse | Attendre. |
| 14 | Rappel de sauvegarde | Tutoiement, plus perso | ✅ codé (tutoiement partout). |
| 15 | Secours | **Code de récupération simple** | → code de récupération de la sauvegarde chiffrée (30/11). |
| 16 | Expliquer la perte | Pas de réponse | Attendre. |
| 17 | Pseudonyme sans e-mail | D'accord ; empreinte / visage ? | Comptes abandonnés (30/11) ; empreinte ✅ codée pour le verrou. |
| 18 | Logo / couleurs | **Vert** ; **jamais d'orange ni de jaune** | Revoir les couleurs des priorités / moments avec le nouveau logo. |
| 19 | Voix | **Dictée essentielle** ; lecture si possible | Dictée (niveau 3) avant lecture (niveau 2). |
| 20 | Jeu | D'accord ; **la personne crée ses propres récompenses** | Points → « récompense réelle débloquée ». |
| 21 | Nom | **« Tout Dans l'Agend'Havior »** | — |
| 22 | Widget | D'accord ; **il faut ouvrir l'appli pour voir la tâche** | ✅ noms masqués par défaut. |
| 23 | iPhone | Oui, identifiant Apple fourni | Adresse dans l'Excel (dossier local) ; à inviter dans TestFlight. |

### ✅ Codé le 29/11 soir (`tda-v28`, APK 1.22, signature `73b12cf5…`) — vérifié sur le Xiaomi le 30/11
1. **Onglet 📅 Agenda** (`js/agenda.js`) : vue mois (points = nombre de tâches, toucher un jour = détail) ou semaine ; tâches avec échéance (sinon rappel), faites (barrées), chaque date des récurrentes. Les tâches sans date n'y sont pas.
2. **Suivi du cycle** (`js/cycle.js`, désactivé par défaut) : consentement explicite, 4 phases estimées (contour pointillé = estimation), bloc « Ton cycle », boutons règles commencées / finies, « 🗓 Mes dates ». Couleurs sans orange ni jaune.
3. **« Es-tu dans cette phase ? »** : carte « Petit point du jour 🌿 » (une par jour max), notification à 9 h au texte discret. Règles : Oui / Pas encore (3 relances max) ; fin : Oui, encore / C'est fini ; autres phases : Oui / Non / Je ne sais pas. Durées = moyenne des 6 derniers cycles.
4. **Confidentialité** : cycle uniquement sur le téléphone (`tda.cycle`), jamais sur le widget, **exclu du fichier de sauvegarde tant qu'il n'est pas chiffré** ; « Désactiver » efface tout.
5. **Widget = agenda** (`WidgetTDA.java`, `WidgetPlugin.java`) : nombre de tâches maintenant + agenda, **noms masqués par défaut**, option ⚙️ pour les afficher. **Depuis le 30/11 : 3 prochains jours** (APK 1.23 ✅ vérifié), puis **présentation en cartes et étiquettes, 4 × 3 par défaut** (APK 1.24 ✅), puis carte « 🎯 À faire » dans l'ordre de priorité (APK 1.25 ✅), largeur minimale 320 dp (APK 1.26 ✅ après redémarrage du téléphone).
- Reste à voir : la notification du cycle à 9 h. Limites : pas de relevé quotidien (énergie, humeur) ni d'export pour la séance (questions 2 et 3). Cycle à perfectionner avec les réponses aux 10 questions.

### ✅ Codé et vérifié le 29/11 (`tda-v21` → `tda-v27`, APK 1.15 → 1.21)
- **Report au choix** 1 h / 3 h / 6 h / 24 h (`REPORTS_MINUTES`, `js/config.js`).
- **Rappels automatiques 1 h et 15 min avant**, toujours mis, avant l'échéance (ou avant le rappel si pas d'échéance ; rien pour une tâche reportée sans échéance). `PRE_RAPPELS_MINUTES` dans `js/config.js`, `TDA.rappels.heureDeReference()`. ✅ vérifié.
- **Rappel facultatif** « X heure(s) / X jour(s) avant l'échéance » ou à une date précise (`rappelAvant: { nombre, unite }`). ✅ vérifié. ⚠️ Change le principe « rappel obligatoire » de l'article de référence : à signaler à Learnhavior.
- **Tutoiement partout** (ton pro et amical). Restent au vouvoiement : `confidentialite.html` et `mentions-legales.html` (à réécrire de toute façon).
- **Verrouillage par code propre à l'appli** (`js/verrou.js`, 4 à 6 chiffres, empreinte PBKDF2, 5 erreurs puis attente croissante, reverrouillage après 1 min). **Empreinte** en raccourci (`VerrouPlugin.java`) ✅. Option visage retirée sur Android (MIUI ne prête pas le visage aux applis) → **Face ID à proposer sur iPhone**. Désactiver / changer le code demande le code ou l'empreinte.
- Bug `registerPlugin` corrigé dans `js/natif.js` (`tda-v23`).
- Reste à vérifier : rappels automatiques d'une **tâche récurrente** (médicament) sur 2–3 jours.

### 🔔 À faire — notifications en haut de la liste (demande de Max, 29/11)
Principe : des solutions dans l'appli, valables sur tous les téléphones. Canal « Rappels » déjà en importance maximale ; Android trie lui-même, la 1ʳᵉ place n'est jamais garantie.
1. Vérifier si la catégorie **« rappel » (`CATEGORY_REMINDER`) ou « alarme » (`CATEGORY_ALARM`)** fait passer nos rappels devant (essai sur le Xiaomi ; probablement modification Java).
2. ✅ **Option « notification en cours »** — **faite le 02/12** (`tda-v43`), voir le journal du 02/12 (soir). Changements par rapport à l'idée du 29/11, à la demande de Max : la notification montre aussi la tâche du moment quand rien n'est commencé, et le **titre est visible par défaut** (masquable). Contenu caché sur l'écran verrouillé (canal « privé »). À tester sur le Xiaomi.

3. **Notification « tâche du moment » vivante, appli fermée** (demandes de Max, 02/12 après le test de tda-v43). Constats : sur **Android 14 et plus, une notification « fixe » (ongoing) peut toujours être balayée** (changement de Google ; elle ne reste fixe que téléphone verrouillé, et pour les appels / médias) ; appli fermée, rien ne la met à jour (ni le widget) ; ses boutons ouvrent l'appli (fonctionnement du plugin Capacitor). **Plan en 5 points (à valider par Max)** :
   1. **Programme calculé à l'avance** (fichier de calcul, testé) : l'appli calcule la tâche du moment et le contenu du widget pour les ~48 h à venir, à chaque instant où ils changent (fin d'un report, changement de moment de vie, rappel, échéance, seuils d'urgence, + toutes les heures), et l'envoie à Android (JSON), comme le widget aujourd'hui.
   2. **Outil Java `TacheDuMomentTDA`** : affiche lui-même la notification et programme une alarme pour l'étape suivante du programme → notification **et widget** à jour appli fermée ; relancé après un redémarrage du téléphone.
   3. **Balayée = elle revient** : impossible d'interdire le balayage depuis Android 14, mais Java est prévenu (« deleteIntent ») et la réaffiche **après un délai réglable dans ⚙️** (décision de Max, 02/12 19 h 15, pour ne pas être envahissant ni « rageant ») : **tout de suite / après 10 s (par défaut, choix de Max 02/12 19 h 21, au lieu de 30 s) / après 30 s / à la prochaine tâche** (= prochaine étape du programme : autre tâche du moment, ou nouveau rappel). Réglage dans `config.js` (`EN_COURS.RETOUR_APRES_BALAYAGE`, liste des choix) et `reglages.retourBalayage`. Délai par une alarme Android à la minute près (autorisation déjà demandée pour les rappels) ; sans elle, Android peut retarder le retour de quelques minutes. Écran allumé (cas normal juste après un balayage), 10 s sont tenues ; en veille profonde, Android limite les alarmes d'une même appli (environ une toutes les 9 min). L'interrupteur ⚙️ reste le moyen de la couper complètement.
   4. **Boutons sans ouvrir l'appli** : un récepteur Java note l'action (« commencée » / « faite », avec l'heure) dans une file d'attente, met à jour la notification (« ▶️ En cours » ou tâche suivante du programme) et le widget, puis l'appli applique la file à sa prochaine ouverture (les tâches restent dans l'appli : Java n'y touche pas). Limite à traiter : les rappels déjà programmés d'une tâche cochée appli fermée (Java essaiera de les annuler).
   5. **Vérifications** : tests du programme, Java compilé hors Android, nouvelle APK testée sur le Xiaomi (balayage, boutons appli fermée, passage à la tâche suivante, widget, redémarrage du téléphone) ; `GUIDE.md`, `AGENTS.md` (piège Android 14), `RELAIS.md`.

### 🎓 À faire — tuto au premier démarrage (demande de Max, 29/11)
3 à 5 écrans courts (tutoiement pro et amical), « Passer » toujours visible, « Revoir le tuto » dans ⚙️, une seule fois (marque dans `js/stockage.js`) ; peut demander les autorisations (notifications, alarmes à la minute près) au bon moment. Ajouter un écran sur la sauvegarde chiffrée (mot de passe + code de récupération). À valider avec Learnhavior. Nouveau fichier `js/tuto.js`. Plan en 5 points.

### 0. Précisions de Max (28/11)
- **Learnhavior = branche commerciale de Psyhavior** (pas une association) → soutien par **pourboire en achat intégré** ; le don (Tipeee) seulement sur le site / la fiche store. Chez Apple, mentionner un paiement externe dans l'appli est encadré → formulation à valider.
- **Logo vert pastel en cours** (Learnhavior / Psyhavior) : changer les couleurs de l'interface **quand il sera reçu**.
- **Suivi du cycle et voix = options** désactivables.
- **Commissions des stores (vérifiées le 28/11)** : Apple UE 26 %, **15 % avec le Small Business Program** ; Google Play UE ≈ 15 % (10 % + 5 % de paiement) sur le premier million. Sur 1,99 € TTC, il reste ≈ **1,41 €** par vente. ≈ 70 ventes iPhone / an pour le compte Apple (99 €/an) ; ≈ 17 ventes Android pour le compte Google (25 $ une fois).

### 1. Modèle économique
- **Appli payante 1,99 €** (achat unique) + soutien facultatif (pourboire intégré ; Tipeee sur le site) avec une page qui explique les coûts (comptes Apple / Google, nom de domaine). Plus de coût de serveur.
- Achat via les stores = aucune donnée bancaire chez nous.

### 2. Couleurs
- **Thème vert pastel** (remplace la palette pêche `tda-v20`) à l'arrivée du logo : variables de `css/style.css`, barre du téléphone, couleur des notifications Android. Vert foncé pour textes et boutons (contraste ≥ 4,5 pour 1). Priorités bien distinctes ; **jamais d'orange ni de jaune**.

### 3. Nom et retrait de toute mention TDA / TDAH
- Nom pressenti **« Tout Dans l'Agend'Havior »** (ou « Tout Dans l'Agenda by LearnHavior »). Centralisé dans `TDA.config.NOM`. Nom court sous l'icône à trouver (≈ 12 caractères).
- **Retirer toute mention de TDA, TDAH ou de pathologie** visible : appli, `aide.html`, `confidentialite.html`, `mentions-legales.html`, nom sous l'icône, notifications, fiche store. Vocabulaire « organisation, bien-être, quotidien » (éviter la réglementation des dispositifs médicaux).
- Peuvent rester (invisibles) : identifiant `io.github.madixsanzeu.tda`, nom du dépôt, préfixe `TDA` dans le code, τ du logo.

### 4. Onglet Agenda + suivi du cycle — v1 codée (voir plus haut)
**❓ 10 questions à ajouter dans l'Excel partagé (Google Drive) — à faire par Max :**
1. 4 phases utiles en séance, ou dates de règles confirmées suffisantes ?
2. Relevé quotidien facultatif (énergie, concentration, humeur, 1 à 5) : utile ? Lesquels ?
3. Forme pour la séance : résumé à l'écran, export (PDF, fichier), ou rien ?
4. Texte des notifications « Petit point du jour 🌿 » : convient-il ?
5. Fréquence : à chaque changement de phase (≈ 4 par cycle) ou seulement au début des règles ?
6. « Pas encore » : relancer combien de fois (proposition : 3, puis silence) ?
7. Avertissement « ni contraception ni suivi de fertilité » : formulation.
8. Widget : noms masqués par défaut avec option — d'accord ?
9. Partage : cycle exclu par défaut — d'accord ?
10. ~~Sauvegarde : inclure le cycle ?~~ → **inclus une fois la sauvegarde chiffrée en place** (30/11) ; à leur signaler.

### 5. Voix — confirmée
Ordre : niveau 1 (expliquer la dictée du clavier dans l'aide) → 2 (lecture 🔊, `@capacitor-community/text-to-speech`) → 3 (dictée 🎤, `@capacitor-community/speech-recognition`) → 4 (commandes simples sans IA en ligne, formulaire prérempli à vérifier). Confidentialité : la dictée Android peut passer par Google (préférer hors ligne) ; à écrire dans `confidentialite.html`. Nouveau fichier `js/voix.js`.

### 6. ~~Comptes : clé protégée + pseudonyme~~ → abandonné le 30/11
Remplacé par la sauvegarde chiffrée vers un dossier choisi (mot de passe + code de récupération).

### 7. ~~Partage par page web avec serveur~~ → remplacé le 30/11
Voir « Partage en lecture seule — options à comparer » en haut (dont l'option (d), page de lecture sans serveur).

### Ordre de travail proposé (à valider par Max)
1. ~~Retrait de la partie web de l'appli~~ ✅ 30/11 (Supabase vidé et en pause ; APK tda-v34 validée sur le Xiaomi ; reste : suppression du projet Supabase, réglage GitHub Pages).
2. ~~🧹 Optimisation et propreté du code~~ ✅ 30/11 (`tda-v35`) ; contrôle mensuel ensuite (`AGENTS.md`).
3. Nom provisoire + retrait des mentions TDA/TDAH ; réécriture de `confidentialite.html` / `mentions-legales.html` (bonnes pratiques du 30/11).
4. **Sauvegarde chiffrée automatique vers un dossier choisi** (+ code de récupération, cycle inclus).
5. Voix niveaux 1 et 2.
6. Notifications en haut de la liste ; tuto.
7. **Comparaison des options de partage**, choix avec Learnhavior, puis fiche explicative + option retenue.
8. Thème vert à l'arrivée du logo ; stores (prix, pourboire conforme).

## Décisions prises
- Format : HTML/CSS/JS sans framework, emballé en **appli Android / iPhone avec Capacitor** ; plus de version web de l'appli (30/11).
- Stockage : sur l'appareil uniquement ; **aucun serveur, aucun compte** (30/11).
- Rappels : notifications locales programmées par le téléphone (`js/natif.js`), sans Internet.
- Priorisation : article « Comment prioriser ses tâches avec un TDAH » (le-tdah-au-quotidien.com), matrice d'Eisenhower (② important avant ③ urgent seul) — ordre remis en question par Sarah (question 1).
- Rappel **facultatif** (29/11) ; rappels automatiques 1 h / 15 min avant ; « Nouveau » automatique (moins de 48 h).
- Dépôt `Madix-Sanzeu/Tout-Dans-L-Agenda` ; APK fabriqué par GitHub Actions.
- Avis et plantages : par les avis des stores uniquement (30/11).
- iPhone : appli native de test (TestFlight), premier test uniquement avec les psychologues de Learnhavior.
- Code : propre et facile à reprendre par un humain comme par une IA (chantier 🧹, 30/11).

## Fait ✅ (appli)
- Phase 1, maquette pour Learnhavior, pages `aide.html`, `confidentialite.html`, `mentions-legales.html`.
- **Sauvegarde fichier** (sans serveur) : « Sauvegarder » (menu Partager) / « Restaurer » (fenêtre de confirmation de l'appli), rappel doux après 14 jours. ✅ Android.
- **Tâches récurrentes** (`js/recurrence.js`) : jours / semaines / mois / ans, tous les N ; « C'est fait » archive et passe à la suivante ; rattrapage des oublis. Calculs testés (changement d'heure, 31 du mois, 29 février).
- **Assistant « 🔁 Rappel récurrent »** (`js/modeles.js`) : 🎂 Anniversaire (âge, rappel cadeau), 💊 Médicament (1 à 6 prises, durée), 🧾 Facture, 📄 Renouvellement, 📅 Chaque semaine, 🌱 Tous les N jours, ✏️ Personnalisé ; séries supprimables.
- **Appli Android** (Capacitor, `js/natif.js`) : notifications locales, sauvegarde par le menu Partager, APK via GitHub Actions (`.github/workflows/android.yml`), publié sur la page « releases » du dépôt. ✅ Testé sur le Xiaomi (notification appli fermée, Play Protect OK).
- **Logo** (`tda-v19`) : τ dans un galet pêche, image exacte de Max détourée (`logo/logo-tda.png`), icônes Android prêtes dans `android-ressources/icones/`. Recette dans GUIDE.md. Déclinaison verte à venir.
- **Couleurs** (`tda-v20`) : palette pêche → à remplacer par le vert pastel.
- Le reste (29/11 et 30/11) : voir les sections plus haut.

## Appli Android : reste à faire
- **Signature** : `android.yml` signe lui-même avec la clé permanente (secret `ANDROID_KEYSTORE_BASE64`, empreinte **SHA-256 `73b12cf5…2e98ea`**). Mise à jour par-dessus ✅ (tâches conservées). Le fichier `tda-android.keystore` est rangé hors GitHub par Max. Recréer le secret : DEPLOIEMENT.md.
- Vérifier les rappels réels appli fermée sur 2 à 3 jours (tâche simple, médicament quotidien).
- Widget 4 × 3 ✅ (APK 1.26, après redémarrage du téléphone).
- Pendant les tests : Max retélécharge l'APK et prévient les testeurs ; mise à jour automatique une fois sur le Play Store.
- Nom sous l'icône « TDA » à remplacer (sans TDA/TDAH).

## Appli iPhone de test, sans Mac
- Ajouter iOS au projet Capacitor ; notifications locales (même code `js/natif.js`). Fabrication sur macOS de GitHub Actions (`.github/workflows/ios.yml`).
- **TestFlight** (compte Apple ≈ 99 €/an) ; psychologues en testeuses « internes » (pas de validation Apple) ; chaque version expire au bout de 90 jours. Tout se règle depuis Windows.
- Option gratuite pour un essai perso : Sideloadly (réinstallation tous les 7 jours, iPhone branché au PC).
- À prévoir : **Face ID / Touch ID** pour le verrou, widget (WidgetKit, même principe : 3 prochains jours), sauvegarde vers l'app Fichiers / iCloud Drive (à l'ouverture de l'appli).
- Plan en 5 points avant de commencer.

## 💡 Idées possibles (rien de décidé)
_Voir aussi `IDEES-AUTRES-APPLIS.md` : capture express / boîte « À trier », relances limitées, re-découper une étape, pièges à éviter._

### Jeu et récompenses
- Idée de Max : points des tâches accomplies. **Simplification de Sarah : la personne crée elle-même ses récompenses** (livre, sortie, journée sans obligations…).
- Pièges : on ne perd jamais rien ; pas de séries ni de classement ; récompenser ce qui coûte (démarrer, tâches ②) ; points pour les tâches faites, pas créées ; désactivable. Fichier `js/jeu.js`, tout local.

### Nom de domaine
- Pas de renommage du dépôt. Un nom de domaine neutre (≈ 10 €/an) peut servir aux pages fixes sans données : confidentialité (exigée par les stores), mentions légales, page de soutien, éventuel lecteur de partage.

## À valider avec Learnhavior (3 psychologues : Sarah, Benjamine, Violaine)
_Questionnaire Excel partagé sur Google Drive (Max y ajoute les questions). Dossier local : `learnhavior/` (questionnaire, présentation PDF)._
- Nom définitif et nom court sous l'icône ; logo τ décliné en vert ?
- Compte développeur Apple / Google au nom de Psyhavior ? (Apple demande un numéro D-U-N-S pour une entreprise.)
- Prix : 1,99 € ou 2,99 € ?
- Les 10 questions du cycle (voir point 4).
- **Nouveau (30/11)** : sauvegarde chiffrée avec mot de passe + code de récupération — acceptable pour leur public ? Comment expliquer simplement la perte possible ?
- **Nouveau (30/11)** : partage en lecture seule — utile ? Option préférée après la comparaison (appli payante, mode lecteur gratuit, PDF, page web de lecture sans serveur) ?
- **Nouveau (30/11)** : avis et plantages uniquement par les avis des stores — d'accord ?
- **Nouveau (02/12) — tâche en cours** : une notification fixe (impossible à balayer) reste en haut des notifications avec la tâche **commencée** (« ▶️ Je commence »), sinon la **première tâche du moment**, avec les boutons « Je commence » et « C'est fait ». Est-ce aidant pour leur public, ou risque de pression / culpabilité (une notification permanente) ? Noms des tâches **visibles par défaut** sur le widget et la notification depuis tda-v44 (masquables dans ⚙️) : d'accord, alors que Sarah avait répondu « il faut ouvrir l'appli pour voir la tâche » (question 22) ? Faut-il un rappel doux quand une tâche reste « en cours » longtemps (ex. au bout de la durée estimée) ?
- **Nouveau (02/12) — notification balayée** : sur Android 14+, on ne peut pas empêcher de balayer la notification « tâche du moment » ; elle revient **après 10 s** par défaut (réglable : tout de suite / 10 s / 30 s / à la prochaine tâche). Ce délai leur convient-il ? Et **si la personne la balaie plusieurs fois de suite**, l'appli doit-elle passer d'elle-même à « à la prochaine tâche » (signe qu'elle est trop présente à ce moment-là), ou faut-il respecter le réglage choisi ? Risque de sentiment d'être « poursuivi » par l'appli ?
- Rappel facultatif (changement par rapport à l'article de référence).
- Questions encore ouvertes : relances (combien, quel intervalle), retard sans culpabiliser, modèles de l'assistant, voix (lecture à la demande ou automatique), jeu (risque d'infantiliser), test iPhone (identifiants Apple).

## Phases suivantes
- ~~Phase 3 — comptes avec chiffrement de bout en bout~~ → **abandonnée le 30/11** (sauvegarde chiffrée vers un dossier choisi à la place).
- **Phase 4 — stores** : Google Play (25 $ une fois) et App Store (≈ 99 $/an, sans Mac grâce à GitHub Actions). Appli payante 1,99 €, pourboire en achat intégré, fiche sans mention de pathologie, « aucune donnée collectée », adresse publique de la politique de confidentialité.
