# Relais — où en est TDA

_Mis à jour le 24/11/2026 (22 h 30) : mise à jour de l'APK par-dessus validée ; piste iPhone sans Mac (TestFlight, Sideloadly en note) ; interface aux couleurs du logo (`tda-v20`) ; clé de signature Android permanente en place ; nouveau logo intégré (`tda-v19`)._
_Ajouts du 25/11 : section « 💡 Idées possibles » (voix, jeu, nom et adresse de l'appli) — rien n'y est décidé. Mail, questionnaire Excel (23 questions) et présentation PDF (6 pages) prêts pour Learnhavior (25/11, 13 h)._
_**30/11 (14 h 30)** : **widget = agenda des 3 prochains jours** (`tda-v29`, APK 1.23) : une colonne par jour (Aujourd'hui / Demain / « mer. 2 »), heure puis titre (si l'option des noms est cochée), 4 tâches max par jour, « — » si rien ; taille conseillée 4 × 3. Réglages `AGENDA.WIDGET_JOURS` / `WIDGET_MAX_PAR_JOUR` dans `js/config.js`. Testé : liste envoyée par l'appli (Chrome) et Java compilé et essayé hors Android. **À vérifier sur le Xiaomi** (retirer puis reposer le widget, l'agrandir en 4 × 3 si les colonnes sont serrées)._
_**30/11 (0 h)** : APK 1.22 validée sur le Xiaomi (widget agenda, cycle, onglet Agenda) ; cycle à perfectionner plus tard. Prochaine session : tester les rappels automatiques d'une tâche récurrente, puis plan en 5 points pour un des chantiers (notifications en haut de la liste, tuto, voix…)._
_**29/11 (21 h 30)** : **codé `tda-v28`** : onglet Agenda (mois / semaine), suivi du cycle en option avec les 4 phases et « Es-tu dans cette phase ? », widget = agenda d'aujourd'hui et de demain (noms des tâches en option). 10 questions sur le cycle à reporter dans l'Excel partagé (voir point 4). **À vérifier sur le Xiaomi** (voir « ✅ Codé le 29/11 soir »)._
_**29/11 (20 h 30, fin de session)** : notes ajoutées — notifications en haut de la liste (catégorie rappel/alarme à confirmer ; option « notification en cours » activée par défaut) et tuto au premier démarrage. Prochaine session : tester les rappels automatiques d'une tâche récurrente, puis plan en 5 points pour l'un de ces chantiers._
_**29/11 (19 h 45)** : APK 1.21 validée sur le Xiaomi : rappels automatiques 1 h / 15 min avant ✅, rappel « X h / X j avant » ✅, plus de mention du visage ✅, empreinte ✅, widget ✅, report au choix ✅._
_**29/11** : réponses de Sarah au questionnaire (tableau « 📋 Réponses au questionnaire » ci-dessous) ; **codé `tda-v21`** : report au choix, rappels 1 h / 15 min avant, message tutoyé, widget Android, verrouillage par code propre à l'appli (+ empreinte / visage en option)._
_**28/11 (2ᵉ échange)** : pas de version web, Learnhavior = branche commerciale de Psyhavior, logo vert en cours (couleurs après), sauvegardes locale quotidienne + en ligne chiffrée pour changement de téléphone, commissions des stores (voir « 0. Précisions »)._
_**Ajouts du 28/11 : premier retour de Learnhavior** (prix, vert pastel, nom, plus aucune mention TDA/TDAH, onglet agenda + suivi du cycle, voix confirmée, comptes par clé + pseudonyme, partage en lecture seule). Voir la section juste en dessous : elle **prime** sur le reste de la fiche en cas de contradiction._

## 🟢 Premier retour de Learnhavior (28/11) — à intégrer
_Retour encore provisoire (le nom est en pourparlers). Rien n'est codé. Chaque chantier : plan en 5 points avant de commencer._

### 📋 Réponses au questionnaire Excel — Sarah (29/11) ; Benjamine et Violaine : en attente
_Une seule psychologue sur trois : attendre les deux autres avant de coder les points où les avis pourraient diverger (surtout n° 1)._

| N° | Sujet | Réponse de Sarah | Note de Claude |
|---|---|---|---|
| 1 | Ordre des cases | **À modifier : urgent avant important** | Contredit l'article de référence (Eisenhower : ② important avant ③ urgent seul). Simple à changer (score). Attendre les 2 autres avis ; sinon réglage ? |
| 2 | Seuils d'urgence (3 j ; 2 h à rendre sous 7 j) | D'accord | — |
| 3 | « Nouveau » 48 h | À modifier : une tâche à moins de 3 jours ne doit pas rester « Nouveau » 48 h | Malentendu probable : « Nouveau » ne retarde rien, une tâche à moins de 3 jours est urgente tout de suite. Proposition : **ne plus afficher « Nouveau » quand la tâche est déjà urgente**, et l'expliquer. |
| 4 | Supprimer les ④ ? | D'accord pour les **garder** (peur de les oublier) | Rien à changer. |
| 5 | « Pas maintenant » | À modifier : **choix du report : 1 h, 3 h, 6 h, 24 h** | Facile. |
| 6 | Relances | Pas de réponse | Attendre les autres. |
| 7 | Retard sans culpabiliser | Pas de réponse | Attendre. |
| 8 | Découpage en étapes | D'accord ; proposer une **aide au découpage** pour les tâches que la personne juge « complexes » | Bouton « Cette tâche est complexe → m'aider à la découper » (questions guidées, sans IA en ligne). |
| 9 | Boîte « À trier » | D'accord ; rappel **« Trier ma boîte » tous les 7 jours**, jour au choix | Utilise le moteur de récurrence existant. |
| 10 | Affichage 30 min avant | À modifier : **rappel 1 h avant puis 15 min avant** | Deux notifications par occurrence (Android : notifications locales, OK). |
| 11 | Prises oubliées | D'accord ; les **noter dans un agenda de suivi des prises** (suivi de l'observance, sans culpabiliser) | Lien avec l'onglet Agenda ; données de santé → local / chiffré, option. |
| 12 | Médicament | D'accord : **une tâche par prise** | Rien à changer. |
| 13 | Modèles | Pas de réponse | Attendre. |
| 14 | Rappel de sauvegarde | À modifier : **tutoiement, plus perso** : « Pense à sauvegarder tes tâches si tu as 2 min devant toi » | → **tutoyer dans toute l'appli ?** à confirmer. |
| 15 | Secours compte | **Code de récupération simple** | Cohérent avec le « kit de secours ». |
| 16 | Expliquer la perte | Pas de réponse | Attendre. |
| 17 | Pseudonyme sans e-mail | D'accord, simple ; **déverrouillage par empreinte / visage ?** | Oui : biométrie du téléphone pour ouvrir l'appli, et passkeys pour le compte. La clé / le code de récupération reste indispensable (changement de téléphone). |
| 18 | Logo / couleurs | À modifier : **vert** (comme envoyé sur WhatsApp) ; **jamais d'orange ni de jaune** | Attention : les couleurs actuelles des priorités / moments contiennent peut-être de l'orange ou du jaune → à revoir avec le nouveau logo. |
| 19 | Voix | **Dictée essentielle** ; lecture à voix haute si possible | Priorité : dictée (niveau 3) avant lecture (niveau 2). |
| 20 | Jeu | D'accord ; **la personne crée elle-même ses récompenses** (acheter un livre, un vêtement, une sortie, un petit plaisir, une journée sans obligations) | Excellente simplification : pas d'univers à dessiner ; points → « récompense réelle débloquée ». |
| 21 | Nom | **« Tout Dans l'Agend'Havior »** | Cohérent avec le retour du 28/11 (nom court sans « TDAH »). |
| 22 | Widget | D'accord ; **confidentialité : il faut ouvrir l'appli pour voir la tâche** | Widget sans titre de tâche (pas de réglage pour l'afficher, ou masqué par défaut). |
| 23 | iPhone | Oui, identifiant Apple fourni | Adresse dans l'Excel (dossier local) ; à inviter dans TestFlight. |

### ✅ Codé le 29/11 soir (`tda-v28`, **APK 1.22**, même signature `73b12cf5…`) — à vérifier sur le Xiaomi
1. **Onglet 📅 Agenda** (`js/agenda.js`) : onglets « 📋 Tâches / 📅 Agenda » sous l'en-tête. Vue **mois** (points = nombre de tâches, toucher un jour = détail) ou **semaine** (liste par jour). Y figurent les tâches avec échéance (sinon rappel), les tâches faites (barrées) et **chaque date des tâches récurrentes**. ✎ ouvre la tâche. Les tâches sans date n'y sont pas.
2. **Suivi du cycle** (`js/cycle.js`, option désactivée par défaut) : ⚙️ → « 🌙 Activer le suivi du cycle » → fenêtre de **consentement explicite** (données de santé, sur le téléphone uniquement, notifications discrètes, estimation ≠ contraception) + premier jour des dernières règles, durées habituelles (28 j / 5 j par défaut). **4 phases** estimées et colorées sur le calendrier (fond teinté ; **contour pointillé = estimation**, plein = règles confirmées) ; bloc « Ton cycle » dans l'Agenda (phase du jour, prochaines règles estimées, boutons « Mes règles ont commencé aujourd'hui » / « Mes règles sont finies », « 🗓 Mes dates » pour ajouter ou supprimer des règles passées). Couleurs des phases sans orange ni jaune.
3. **« Es-tu dans cette phase ? »** : carte « Petit point du jour 🌿 » en haut de la vue Tâches, au plus une par jour ; **notification à 9 h** dans l'appli Android (texte discret, jamais « règles »). Règles suivantes : Oui / Pas encore (relance le lendemain, 3 fois max, puis silence) ; fin des règles : Oui, encore / C'est fini ; autres phases : Oui / Non / Je ne sais pas (une fois par phase, gardé dans un historique pour la séance). « Plus tard » = demain. Les réponses « Oui » / « Pas encore » / « C'est fini » corrigent l'estimation ; durées = moyenne des 6 derniers cycles.
4. **Confidentialité** : données du cycle seulement sur le téléphone (`tda.cycle`), jamais au serveur ni sur le widget, **exclues du fichier de sauvegarde** en attendant la réponse à la question n° 10 ; « Désactiver » efface tout. Section ajoutée dans `confidentialite.html` (reste à y retirer les mentions TDA/TDAH).
5. **Widget = agenda** (Java modifié : `WidgetTDA.java`, `WidgetPlugin.java`, mise en page) : nom + nombre de tâches maintenant + « Aujourd'hui : / Demain : » avec une ligne par tâche (6 max). **Noms masqués par défaut** (« 14:30  Une tâche ») ; option ⚙️ « Afficher le nom des tâches sur le widget » (appli Android seulement). Le widget retire lui-même les heures passées (redessiné toutes les 30 min). Taille conseillée passée à 3 × 3.
- Testé dans Chrome (aucune erreur) : agenda mois / semaine / détail, récurrentes, activation refusée sans la case de consentement, phases (28 j : ovulatoire J13–J15), question lutéale → Oui, puis le 30/11 question règles → Pas encore (attendues = 1/12), ajout d'un cycle passé (moyenne recalculée à 29 j), sauvegarde sans cycle, désactivation = effacement ; **appli Android simulée** : widget sans titres puis avec, notification du cycle programmée à 9 h au texte discret, rien du cycle sur le widget. Calculs du cycle testés à part (cycles courts, relances, fin des règles). Code Java du widget compilé et essayé hors Android (fausses classes Android).
- ✅ **Vérifié sur le Xiaomi (30/11, 0 h)** : widget agenda OK ; suivi du cycle activé, fonctionne (**à perfectionner plus tard**, avec les réponses aux 10 questions) ; onglet Agenda bien lisible sur le téléphone.
- Reste à voir : la notification du cycle à 9 h (« Petit point du jour 🌿 »).
- Limites : l'Agenda ne montre pas les tâches sans date ; pas encore de relevé quotidien (énergie, humeur) ni d'export pour la séance (questions 2 et 3).

### 📱 29/11 soir — retour de Max (APK 1.17) → `tda-v24` puis `tda-v25`, APK 1.19
- ✅ Déverrouillage par **empreinte** : fonctionne.
- **Option « visage » retirée de l'appli Android** (décision de Max, `tda-v26`, APK 1.20) : textes et boutons ne parlent plus que de l'empreinte. **À garder pour l'iPhone : proposer Face ID** dans la version TestFlight (voir « Appli iPhone de test »).
- ℹ️ **Visage impossible sur le Xiaomi** : comme la plupart des Android (hors Pixel et quelques autres), le déverrouillage par visage de MIUI est jugé trop peu sûr par Android pour être prêté aux applis (classe « pratique », pas « biométrie »). Aucune appli ne peut l'utiliser : rien à corriger de notre côté. Sur iPhone, Face ID sera utilisable (version TestFlight).
- ✅ Widget : affiche le bon nombre de tâches.
- ✅ **Vérifié sur le Xiaomi (29/11, 19 h 40)** : le rappel automatique est arrivé ; plus aucune mention du visage dans l'appli Android.
- **Rappels automatiques 1 h et 15 min avant, toujours mis** (décision de Max, `tda-v27`, APK 1.21) : sans rien choisir dans le formulaire, avant l'**échéance** de la tâche (ou avant son rappel si elle n'a pas d'échéance, ex. médicament ; rien pour une tâche sans échéance reportée avec « Pas maintenant »). Le rappel du formulaire (X h / X jours avant, ou date précise) reste **facultatif** et s'ajoute. Fonction `TDA.rappels.heureDeReference()`. Testé (échéance seule, échéance + rappel, rappel seul, reportée, récurrente, appli ouverte).
- ❌ → corrigé : **pas de rappel 1 h avant** pour une tâche simple « test » à 20 h. Les rappels « Dans 1 h / Dans 15 min » n'existaient que pour les tâches récurrentes. **Désormais pour toutes les tâches qui ont un rappel**, sauf une tâche reportée avec « Pas maintenant ». Réglage déplacé : `PRE_RAPPELS_MINUTES` (en haut de `js/config.js`, plus dans `RECURRENCE`).
- **Rappel facultatif et relatif à l'échéance** (décisions de Max, 29/11 ; `tda-v25`, APK 1.19) : « 🔔 Me le rappeler (facultatif) » = liste **Pas de rappel / Avant l'échéance… (X heure(s) ou X jour(s)) / À une date précise…** (pour une tâche sans échéance). Aperçu de la date calculée (« → demain 20:00 »), refus si l'échéance manque ou si le rappel tomberait dans le passé. Le choix est gardé dans la tâche (`rappelAvant: { nombre, unite }`) et recalculé si l'échéance change. Les boutons « Dans 15 min / 1 h / À 18 h / Demain 9 h » sont supprimés. Rappel toujours nécessaire pour une tâche qui se répète. `RAPPEL_PAR_DEFAUT_MINUTES` supprimé. ⚠️ Change le principe « rappel obligatoire » (article de référence) : à signaler à Learnhavior.
- Testé dans Chrome : tâche sans rappel, rappel « 2 jours avant » (calcul, enregistrement, réouverture), refus sans échéance et dans le passé, date précise, liste Android (tâche simple : 1 h + 15 min avant ; tâche reportée : rien en plus), rappel « Dans 1 h » appli ouverte.
- ~~À vérifier sur le Xiaomi : rappels 1 h / 15 min avant~~ ✅ vérifié le 29/11.
- ✅ Rappel choisi « X h / X jours avant l'échéance » : vérifié sur le Xiaomi (29/11).
- Reste à vérifier : les rappels automatiques (1 h / 15 min avant) d'une **tâche récurrente** (médicament) sur 2–3 jours.
- **À faire — notifications en haut de la liste (demande de Max, 29/11).** Principe de Max : **des solutions dans l'appli**, valables sur tous les téléphones, pas des réglages propres à un modèle (le tri MIUI n'a pas été trouvé). Canal « Rappels » déjà en importance maximale (5, « urgente »). Android trie lui-même (conversations et notifications « en cours » d'abord, puis importance, puis heure) : la 1ʳᵉ place n'est jamais garantie.
  1. **Vérifier et confirmer** si classer nos rappels comme **« rappel » (`CATEGORY_REMINDER`) ou « alarme » (`CATEGORY_ALARM`)** les fait passer devant les autres notifications de même importance (« urgente ») : essai sur le Xiaomi avec plusieurs notifications d'autres applis déjà présentes. Probablement une modification Java (l'extension Capacitor ne règle pas la catégorie).
  2. **Option « notification en cours »** (non balayable, reste en haut) : réglage dans ⚙️, **activé par défaut**, que la personne peut couper. À préciser au moment du plan : contenu (ex. « N tâches à faire maintenant », sans titres par défaut, comme le widget), quand elle disparaît (tâche faite / reportée), et lien avec le verrouillage (ne rien révéler sur l'écran verrouillé). Plan en 5 points avant de coder.

### 🐞 29/11 matin — bug trouvé grâce au message d'erreur (`tda-v23`, APK 1.17)
- Sur le téléphone, ⚙️ affichait « Indisponible : window.Capacitor.registerPlugin is not a function ». Cause : dans l'APK (sans paquet JavaScript de Capacitor), `registerPlugin` n'existe pas. **Corrigé** dans `js/natif.js` (`maison()`) : on passe par `Capacitor.Plugins.NomDeLOutil`, sinon par `Capacitor.nativePromise(…)`. Testé en simulant les deux cas, sans `registerPlugin`.
- Le **widget** passait par le même chemin : il n'a probablement jamais reçu le nombre de tâches (il affichait sans doute « Ouvrir l'appli pour commencer »), et l'erreur pouvait interrompre l'affichage de la fin de la liste. Corrigé + protégé (`try/catch` : un souci de widget n'empêche plus jamais l'appli de s'afficher).
- ✅ Vérifié sur le Xiaomi (29/11) : empreinte cochable et fonctionnelle ; widget avec le bon nombre de tâches.

### 📱 Retour de Max sur le téléphone (29/11, APK 1.15) → corrections `tda-v22`
- ✅ « Pas maintenant » au choix : fonctionne.
- ✅ Widget : fonctionne, redimensionnement OK.
- ⏳ Rappels 1 h / 15 min avant (tâches récurrentes) : pas encore vérifié.
- **Tutoiement partout** (décision de Max : ton pro et amical, pas « copain copain ») : appli, `aide.html`, messages et notifications. Restent au vouvoiement : `confidentialite.html` et `mentions-legales.html` (textes juridiques, à réécrire de toute façon : plus de mention TDA/TDAH, données du cycle).
- ❌ → corrigé : **l'empreinte / le visage n'était pas proposé**. La case est maintenant toujours visible dans l'appli Android quand le verrou est actif ; si le téléphone ne le permet pas, elle est grisée et **la raison s'affiche** (ex. aucune empreinte enregistrée ; sur Xiaomi, le déverrouillage par visage n'est en général pas proposé aux applis : il faut une empreinte). → **Max : relire ce message dans ⚙️ et me le transmettre si la case reste grisée.**
- **Nouveau : enlever le verrouillage, changer le code ou retirer l'empreinte demande d'abord le code actuel (ou l'empreinte)** : fenêtre « C'est bien toi ? », même compteur d'erreurs que l'écran de verrouillage.

### ✅ Codé le 29/11 (`tda-v21`) — à vérifier sur le Xiaomi
1. **Report au choix** : « Pas maintenant » ouvre une fenêtre 1 h / 3 h / 6 h / 24 h (`REPORTS_MINUTES` dans `js/config.js`).
2. **Tâches récurrentes** : visibles dans la liste **1 h avant** (au lieu de 30 min) ; **rappels « 🔔 Dans 1 h » puis « Dans 15 min »** en plus du rappel à l'heure (`RECURRENCE.PRE_RAPPELS_MINUTES`, `[]` pour les supprimer). Android : notifications programmées ; appli ouverte : `rappels.js` (marques dans `tache.preRappelsFaits`). Le serveur web ne les reçoit pas.
3. **Rappel de sauvegarde tutoyé** : « Pense à sauvegarder tes tâches si tu as 2 min devant toi 💾 » (puis tutoiement partout en `tda-v22`).
4. **Widget Android 3 × 2** (`android-ressources/java/WidgetTDA.java`, `WidgetPlugin.java`, `android-ressources/widget/`) : nom de l'appli + nombre de tâches à faire maintenant, **jamais les titres** ; toucher = ouvrir l'appli. Couleurs neutres provisoires (à refaire avec le logo vert).
5. **Verrouillage par code propre à l'appli** (décision de Max : PAS le code du téléphone, pour pouvoir prêter son téléphone et son code) : option « 🔒 Verrouiller l'appli avec un code » dans ⚙️ ; code de 4 à 6 chiffres, jamais stocké en clair (empreinte PBKDF2) ; **empreinte / visage = raccourci facultatif** (Android, `VerrouPlugin.java` avec androidx.biometric, bouton « Utiliser mon code ») ; 5 erreurs puis attente croissante (compteur conservé même si on ferme l'appli) ; reverrouillage après 1 min d'absence (`VERROU_APRES_MINUTES`) ; avertissement « code oublié = réinstaller, tâches perdues sauf sauvegarde ». Nouveau fichier `js/verrou.js`.
- Testé dans Chrome (aucune erreur) : choix du report, pré-rappels (liste Android et appli ouverte), message tutoyé, verrou (code faux / différent, 5 erreurs, Échap bloqué, bon code, reverrouillage au retour), et en **simulant l'appli Android** : widget mis à jour (2 → 1 après « C'est fait »), empreinte acceptée / refusée puis code.
- **Non testable ici : le code Java** (widget, empreinte). Il est compilé par GitHub Actions ; à vérifier sur le Xiaomi : poser le widget (appui long sur l'écran d'accueil → Widgets), activer le verrou + l'empreinte, quitter 1 min puis revenir.
- Limites connues : l'aperçu de l'appli dans les « applis récentes » peut montrer l'écran pendant la minute qui précède le reverrouillage ; toute empreinte enregistrée dans le téléphone peut ouvrir l'appli si le raccourci est activé (dit dans les réglages). Version iPhone (Face ID, widget) : plus tard, avec TestFlight.

### 0. Précisions de Max (28/11, 2ᵉ échange) — priment sur les points ci-dessous
- **Pas de version web** : uniquement les applis Android / iPhone. Seule exception : la page web de partage en lecture seule (point 7).
- **Learnhavior = branche commerciale de l'entreprise Psyhavior** (pas une association) → pas d'exception « organisme à but non lucratif » : dans l'appli, le soutien passe par un **pourboire en achat intégré**, qui peut expliquer qu'un don est aussi possible sur le site. ⚠️ Chez Apple, mentionner ou mettre un lien vers un paiement externe depuis l'appli est encadré (lien sortant possible dans l'UE, mais avec commission) → formulation à faire valider ; le plus sûr : parler du don sur le site web et la fiche store, pas dans l'appli iPhone.
- **Logo vert pastel en cours de création** (par Learnhavior / Psyhavior). On changera les couleurs de l'interface **quand le logo sera reçu**, en s'accordant sur lui. Ne rien faire d'ici là.
- **Suivi du cycle et commande vocale = options** (désactivables).
- **Sauvegardes** : sauvegarde **locale quotidienne** ; sauvegarde **en ligne chiffrée** uniquement pour changer de téléphone ou réinstaller l'appli. Toutes les données en ligne sont chiffrées.
- **Clé** : avertissement clair **à l'installation** sur l'importance de garder la clé unique et personnelle ; la responsabilité de la clé (et donc des données) revient à la personne, avec les mentions légales correspondantes (CGU, `mentions-legales.html`, `confidentialite.html`).
- **Commissions des stores (vérifiées le 28/11)** : Apple, achat intégré dans l'UE = 26 %, **15 % avec le Small Business Program** (inscription à demander, moins d'1 M$ de revenus par an) ; Google Play (depuis le 30/06/2026, UE) = **10 % de frais de service + 5 % de frais de paiement** sur le premier million de dollars annuel, soit ≈ 15 %. Même taux pour l'achat de l'appli et pour un pourboire. Prix TTC : la TVA (20 %) s'enlève avant → sur 1,99 €, il reste ≈ **1,41 €** par vente. Rentabilité : ≈ 70 ventes iPhone par an pour le compte Apple (99 €/an) ; ≈ 17 ventes Android pour le compte Google (25 $ une fois).

### 1. Modèle économique
- **Appli payante 1,99 €** (achat unique) **+ don facultatif via Tipeee**, avec une page qui explique les coûts (compte Apple ≈ 99 €/an, Google ≈ 25 $ une fois, nom de domaine ≈ 10 €/an, serveur…) et pourquoi le don est essentiel pour faire vivre l'appli dans la durée.
- ⚠️ **À vérifier avant les stores** : Apple refuse en général un bouton de don externe (Tipeee, Ko-fi…) dans l'appli (règle 3.1.1 : les « pourboires » au développeur passent par l'achat intégré), sauf organisme à but non lucratif approuvé ; Google Play impose aussi son système de paiement pour les dons au développeur, sauf dons défiscalisés à un organisme reconnu. Pistes : (a) don par achat intégré « pourboire » dans les versions store, Tipeee seulement sur le site web ; (b) si Learnhavior est une association reconnue, faire valider le statut auprès d'Apple / Google.
- ~~Conséquence : la version web gratuite… la garder comme version de test~~ → **décidé (28/11) : pas de version web** (sauf la page de partage).
- Achat via les stores = aucune donnée bancaire chez nous (bon pour le RGPD).
- Ordre de grandeur : les stores prennent environ 15 % → ≈ 1,69 € par vente ; ≈ 60 ventes par an couvrent le compte Apple.

### 2. Couleurs
- **Thème vert pastel apaisant** (remplace la palette pêche `tda-v20`). Changement simple (variables de `css/style.css`, `theme-color`, manifest, couleur des notifications Android).
- Règle : le vert pastel pour les fonds et surfaces, un **vert plus foncé** pour textes et boutons (contraste ≥ 4,5 pour 1). Vérifier que les couleurs des priorités restent bien distinctes du nouveau fond.
- **Logo** : le galet τ est pêche → à décliner en vert ? (question à Learnhavior ; ne pas redessiner : recolorer l'image d'origine de Max).

### 3. Nom et retrait de toute mention TDA / TDAH
- Nom pressenti : **« Tout Dans l'Agend'Havior »**, encore en pourparlers avec **« Tout Dans l'Agenda by LearnHavior »**. Centralisé dans `TDA.config.NOM`.
- **Retirer toute mention de TDA, TDAH ou d'une pathologie** partout où l'utilisateur la voit : textes de l'appli, `aide.html`, `confidentialite.html`, `mentions-legales.html`, nom sous l'icône, notifications, fiche store, présentation. Raison (Learnhavior) : cela pourrait être vu comme une promesse de traitement. En plus : un logiciel présenté comme aidant à traiter une pathologie peut relever de la réglementation des dispositifs médicaux → vocabulaire « organisation, bien-être, quotidien », jamais « symptômes », « traitement », « soigner ».
- **Nom court sous l'icône** : « TDAH » est **abandonné** (décision du 25/11 caduque). Nouveau nom court à trouver (≈ 12 caractères : ex. « Agend'Havior », « Tout Dans… »).
- Peuvent rester (invisibles ou neutres) : l'identifiant Android `io.github.madixsanzeu.tda`, le nom du dépôt, le préfixe `TDA` dans le code, le τ du logo (« T » de Tâches). À trancher : l'option « version discrète » devient sans objet.
- Questions de l'appli qui parlent du TDAH (ex. modèles, aide) : reformuler.

### 4. Onglet « Agenda » avec suivi du cycle menstruel (nouveau)
**Décisions de Max (29/11, 20 h 30) — v1 codée le soir même (`tda-v28`, voir « ✅ Codé le 29/11 soir ») :**
- **Onglet Agenda** + **suivi du cycle avec les 4 phases dès le départ** (pas une v1 « règles seulement »).
- Question au changement de phase estimé : « Es-tu dans cette phase ? ». Pour les règles, réponses **Oui / Pas encore / C'est fini** (corrigent l'estimation).
- **Le widget affiche l'agenda** (prochaines tâches du jour) ; **option dans ⚙️ pour afficher ou non le nom des tâches** sur le widget (masqué par défaut, comme demandé par Sarah, question 22). Le cycle n'apparaît **jamais** sur le widget.

**❓ Questions à ajouter dans l'Excel partagé (Google Drive) — à faire par Max :**
1. Phases ou règles seules : l'estimation des 4 phases (folliculaire, ovulatoire, lutéale) est peu fiable, surtout avec un cycle irrégulier ou une contraception hormonale. Les 4 phases vous sont-elles utiles en séance, ou les dates de règles confirmées suffisent-elles ?
2. Relevé quotidien facultatif (énergie, concentration, humeur, de 1 à 5) à côté des phases : utile ? Lesquels ?
3. Forme pour la séance : résumé à l'écran, export (PDF, fichier), ou rien ?
4. Texte des notifications sur l'écran verrouillé : « Petit point du jour 🌿 » vous convient-il ? Autre formulation ?
5. Fréquence : une question à chaque changement de phase estimé (≈ 4 par cycle), ou seulement au début des règles ?
6. Si « Pas encore » : reposer la question le lendemain, combien de fois au maximum (proposition : 3, puis silence) ?
7. Avertissement « ce n'est ni une contraception ni un suivi de fertilité » : formulation à valider.
8. Widget : nom des tâches masqué par défaut avec option pour l'afficher — d'accord ?
9. Partage (plus tard) : le cycle exclu par défaut — d'accord ?
10. Sauvegarde : le fichier de sauvegarde (non chiffré pour l'instant) doit-il contenir les données du cycle, ou les exclure tant que la sauvegarde chiffrée n'existe pas ?

- **Onglet Agenda** : vue calendrier (semaine / mois) des tâches et rappels.
- **Suivi du cycle** : la personne renseigne ses dates de règles ; l'appli estime les **4 phases** (menstruelle, folliculaire, ovulatoire, lutéale) et demande par notification « Es-tu dans cette phase ? » pour confirmer ou corriger. Objectif : anticiper, et donner aux psychologues une vision de l'impact du cycle sur le quotidien.
- Points de conception (avis de Claude, à valider) :
  - **Facultatif, désactivé par défaut**, activable dans ⚙️ (pas de question de genre).
  - **Données de santé = catégorie particulière du RGPD (art. 9)** : consentement explicite, stockage **sur l'appareil uniquement**, et en ligne seulement chiffré de bout en bout (phase 3). À ajouter dans `confidentialite.html`.
  - **Notifications discrètes** sur l'écran verrouillé (« Petit point du jour 🌿 », jamais « règles » en clair), comme l'option « masquer les titres ».
  - Pour être utile aux psychologues, ajouter un **petit relevé quotidien facultatif** (énergie, concentration, humeur, de 1 à 5) affiché sur le calendrier à côté des phases, et un **export / résumé** à montrer en séance.
  - Prévoir les cycles irréguliers et la contraception hormonale (phases peu marquées) : la confirmation « Es-tu dans cette phase ? » sert justement à corriger l'estimation. Ne jamais présenter l'estimation comme fiable (ni contraception, ni fertilité).
  - Fréquence : une question au changement de phase estimé, pas tous les jours.
- Faisabilité : moyen (nouveau fichier `js/cycle.js` + `js/agenda.js`), tout local.

### 5. Voix — **confirmée**
- Voir « Idée n° 1 » plus bas (passe de « possible » à « décidée »). Ordre conseillé : niveau 1 (expliquer la dictée du clavier dans l'aide) → 2 (lecture 🔊) → 3 (dictée 🎤) → 4 (commandes vocales simples).

### 6. Comptes : clé protégée + pseudonyme
- Comptes **uniquement sous pseudonyme**, sans e-mail, avec une **clé protégée** → c'est la phase 3 (chiffrement de bout en bout) qui devient décidée.
- Point dur : **clé perdue = données perdues**. Prévoir un « kit de secours » à l'inscription (clé imprimable / QR code, copie dans le fichier de sauvegarde) et le dire très simplement. Piste moderne à étudier : les **passkeys** (déverrouillage par empreinte / visage).

### 7. Partager la vue de son agenda (lecture seule)
- Exemple : une personne partage son agenda à son conjoint, qui **n'achète pas l'appli** et voit simplement une **page web**.
- **Faisable avec le chiffrement** : l'appli crée un lien de partage contenant une clé de lecture placée après le `#` de l'adresse (jamais envoyée au serveur) ; la page web déchiffre dans le navigateur. Le serveur ne voit toujours rien.
- Règles proposées : lecture seule ; la personne choisit **ce qu'elle partage** (tâches oui, **cycle non par défaut**, titres masquables) ; **révocable à tout moment** (nouveau lien) ; liste des partages actifs visible. Tout lien transmis peut être retransmis : le dire.
- Dépend de la phase 3 (serveur de synchronisation).

### Ordre de travail proposé (à valider par Max)
1. Nom provisoire + retrait des mentions TDA/TDAH (rapide). Thème vert : **seulement quand le nouveau logo sera reçu**.
2. Voix niveaux 1 et 2.
3. ~~Onglet Agenda (vue calendrier), puis suivi du cycle (local).~~ ✅ codé le 29/11 (`tda-v28`) ; ajustements selon les réponses aux 10 questions.
4. Phase 3 : comptes clé + pseudonyme, chiffrement.
5. Partage en lecture seule.
6. Stores (prix, don conforme aux règles Apple / Google).

### 🎓 Projet : tuto au tout premier démarrage (demande de Max, 29/11)
- Un court parcours guidé à la **première ouverture** de l'appli : à quoi sert l'appli, ajouter une tâche, les priorités, « Pas maintenant », les rappels automatiques (1 h / 15 min avant) et le rappel facultatif, ⚙️ (verrouillage par code + empreinte, sauvegarde), le widget.
- Pistes : quelques écrans à faire défiler (3 à 5 max, texte court, tutoiement pro et amical), bouton « Passer » toujours visible, « Revoir le tuto » dans ⚙️ ; ne s'affiche qu'une fois (marque dans `js/stockage.js`). Peut aussi demander les autorisations (notifications, alarmes à la minute près) au bon moment, en expliquant pourquoi.
- Penser au public : peu de texte, une idée par écran, aucune obligation de tout lire. À valider avec Learnhavior (contenu et ton). Plan en 5 points avant de coder ; nouveau fichier `js/tuto.js`.

## Décisions prises
- Format : PWA (site installable), HTML/CSS/JS sans framework.
- Stockage des tâches : sur l'appareil uniquement (localStorage) ; comptes peut-être en phase 3.
- Priorisation : article « Comment prioriser ses tâches avec un TDAH » (le-tdah-au-quotidien.com), avec la matrice d'Eisenhower (② important passe avant ③ urgent seul).
- ~~Rappel obligatoire~~ → **rappel facultatif** (29/11) ; « Nouveau » automatique (moins de 48 h).
- Hébergement de l'appli : GitHub Pages, dépôt `Madix-Sanzeu/Tout-Dans-L-Agenda`, adresse https://madix-sanzeu.github.io/Tout-Dans-L-Agenda/
- Rappels appli fermée : notifications push via un projet Supabase dédié « TDA » (`qcnxjmmcrxrnjnrzcqrn`, Paris), dans l'organisation « madix's Org », séparé de « Max Kompte ».
- Don : ~~décision repoussée~~ → **28/11 : appli à 1,99 € + don Tipeee** (voir le retour de Learnhavior ; conformité aux règles des stores à vérifier). `LIEN_DON` vide = bouton caché.
- Avis des testeurs : lien vers les « issues » GitHub (`LIEN_AVIS`).
- iPhone (24/11) : éviter la version web (amenée à disparaître) → appli native de test. Premier test iPhone **uniquement avec les psychologues de Learnhavior**.
- **28/11 (Learnhavior)** : thème vert pastel ; aucune mention de TDA/TDAH ; onglet Agenda + suivi du cycle ; voix confirmée ; comptes par clé + pseudonyme ; partage en lecture seule à étudier.

## Fait ✅
- Phase 1 et maquette pour Learnhavior (voir l'historique Git).
- Phase 2, côté appli :
  - `js/push.js` : activation avec consentement explicite, option « masquer les titres », désactivation qui efface les données du serveur ;
  - `sw.js` : réception des notifications push ;
  - pages `aide.html` (installation Android / iPhone), `confidentialite.html` (RGPD) et `mentions-legales.html` ;
  - liens dans le pied de page (dont « Donner mon avis »).
- Phase 2, côté serveur, **déployé et testé** (abonnement, synchronisation, refus d'un mauvais secret, planificateur chaque minute, effacement après envoi) ; contrôle de sécurité Supabase OK (`pg_net` déplacé hors du schéma public).
- L'appli est branchée sur le serveur (`PUSH` rempli dans `js/config.js`) et publiée sur GitHub Pages.
- Clés VAPID générées : la publique est dans le code, la privée dans `CLES-PRIVEES-NE-PAS-PUBLIER.txt` (dossier local uniquement, exclu de Git).
- Sauvegarde des tâches (sans serveur) : stockage persistant, boutons « Sauvegarder » (menu Partager sur téléphone) / « Restaurer » (avec confirmation), rappel doux après 14 jours sans sauvegarde. Testé dans Chrome (ordinateur) ; `sw.js` passé en `tda-v5`. Publié sur GitHub Pages. Testé sur Android le 24/11 : sauvegarde et restauration OK ; la confirmation native `confirm()` ne s'affichait pas → remplacée par une fenêtre de l'appli (`demanderConfirmation()` dans app.js, `sw.js` en `tda-v6`).
- Android (MIUI) : une 2ᵉ fenêtre TDA vide peut rester dans les applis récentes après un partage. Effet du système, non corrigeable côté PWA (`launch_handler` non géré sur Chrome Android) : il suffit de la balayer.
- **Rappel push appli fermée testé sur Android le 24/11 : la notification arrive.** ✅
- **Tâches récurrentes** (24/11) : tous les jours / semaines (jours au choix) / mois / ans, ou tous les N. « C'est fait » archive une copie et passe à la date suivante (annulable) ; zone « Récurrentes à venir » ; rattrapage des oublis ; dates suivantes envoyées à l'avance au serveur push (14 dates max sur 31 jours). Nouveau fichier `js/recurrence.js`, `sw.js` en `tda-v8`. Testé : calculs de dates (changement d'heure, 31 du mois, 29 février, toutes les 2 semaines), parcours complet dans Chrome, liste envoyée au serveur.
- **Assistant « 🔁 Rappel récurrent »** (24/11, `js/modeles.js`, `sw.js` en `tda-v9`) : 7 modèles. 🎂 Anniversaire (rappel cadeau X jours avant ; âge affiché dans le titre si l'année est connue, mis à jour chaque année — `tda-v10`), 💊 Médicament (1 à 6 prises par jour, tous les jours / certains jours / tous les N jours, pas d'arrêt / N jours / jusqu'au…), 🧾 Facture ou paiement, 📄 Renouvellement, 📅 Chaque semaine, 🌱 Tous les N jours, ✏️ Personnalisé. Séries supprimables d'un coup ; date de fin dans le moteur ; personnalisation via ✎ (« Répéter » + « jusqu'au »). Le champ « Répéter » n'apparaît plus à la création d'une tâche simple. Testé dans Chrome : les 7 modèles, prises programmées, suppression de série, aucune erreur.
- Mise à jour des téléphones fiabilisée (24/11, `tda-v11`) : `sw.js` vérifie chaque fichier auprès du serveur (`cache: 'no-cache'`) au lieu de se fier à la mémoire de 10 min de GitHub Pages, qui pouvait mélanger une page neuve et d'anciens scripts. Numéro de version affiché en bas de l'appli. **Vérifié sur téléphone le 24/11** : mise à jour reçue, assistant « Rappel récurrent » et âge des anniversaires OK.
- **Incident du 24/11 : plus de rappels appli fermée.** Dans la nuit, le serveur a effacé l'abonnement du téléphone (adresse de notification refusée par Google, probablement notifications coupées ou économies de batterie MIUI). L'appli ne s'en apercevait pas et le serveur refusait ses synchronisations (403). Corrigé (`tda-v12`) : réparation automatique (réabonnement au démarrage, au retour dans l'appli, sur erreur 403 ou changement d'adresse), état de la dernière synchronisation dans ⚙️, bouton « Envoyer une notification de test » (action serveur `tester`), journal côté serveur quand un abonnement expire. Fonctions `tda-rappels` et `tda-envoi` redéployées. Testé dans Chrome avec un faux serveur ; à vérifier sur le téléphone.
- **Diagnostic (24/11, Xiaomi + Chrome)** : le site est « géré par l'application » TDA (permission déléguée à l'appli installée). Android autorise les notifications pour TDA et pour Chrome, mais à chaque ouverture la page voit la permission « non accordée ». Chrome annule alors l'abonnement push, Google répond 410 au serveur, l'appareil est effacé. Défaut Chrome / appli web installée, pas de l'appli ni du serveur. Test de notification : OK une fois (12:54–12:55), puis adresse annulée à 12:57.
- **Garde-fou (`tda-v13`)** : bandeau rouge « ⚠️ Vos rappels sont coupés » sur l'écran principal dès que la permission a sauté, bouton « Réactiver les rappels » (permission + réabonnement en un toucher). Le bouton « Activer les notifications » de ⚙️ fait la même chose. Testé dans Chrome (3 cas : OK, coupé puis réactivé, coupé puis refusé).
- **Appli Android (24/11, `tda-v14`)** : Capacitor + notifications locales programmées par Android (`js/natif.js`), sans serveur ni Internet. Sauvegarde par le menu Partager d'Android. APK fabriqué par GitHub Actions (`.github/workflows/android.yml`) et publié à https://github.com/Madix-Sanzeu/Tout-Dans-L-Agenda/releases/download/apk/TDA.apk. Identifiant `io.github.madixsanzeu.tda`, nom sous l'icône « TDA ». Nom de l'appli centralisé dans `TDA.config.NOM` (changement de nom prévu, voir la recette dans GUIDE.md). Testé dans Chrome en simulant l'appli Android (rappels programmés, garde-fou, test, réglage minute près, sauvegarde) ; **testé sur le Xiaomi le 24/11 : notification de test reçue appli fermée, et l'APK a passé les analyses de sécurité du téléphone (Play Protect)**.
- **Logo (24/11 soir, `tda-v19`)** : la lettre grecque τ (tau, « T » de Tâches) dans un galet pêche, dans l'esprit de Psy'Havior (ψ) et Learn'Havior (λ). C'est **l'image exacte fournie par Max** (`logo/logo-tda-original.png`), seulement détourée (`logo/logo-tda.png`) : pas de redessin, pour garder tous les détails (un premier redessin en SVG, `tda-v15`, n'était pas assez fidèle). Remplace `icone.svg` (image glissée dedans), `icone-192.png`, `icone-512.png` et l'icône Android : images toutes prêtes dans `android-ressources/icones/` (5 tailles, fond blanc, galet jamais coupé même par un masque rond), copiées par `android.yml` ; l'outil `@capacitor/assets` est abandonné (il rétrécissait le logo, puis ne fabriquait plus rien sans `icon-only.png`). Recette « Changer le logo » dans GUIDE.md. _(28/11 : déclinaison verte à décider.)_
- **Couleurs de l'interface (24/11, `tda-v20`)** : palette « pêche » du logo dans `css/style.css` (fond `#fdf6f2`, principal `#a24d24`, principal clair `#fde4d6`, texte `#2e1a12` ; mode sombre : principal `#f0a07c`). Barre du téléphone (`theme-color`, manifest) en `#fdf6f2`, couleur des notifications Android `#b55b2f`. Contrastes vérifiés (≥ 4,5 pour 1). Couleurs des priorités et des moments inchangées. **28/11 : refusée par Learnhavior → passer au vert pastel.**
- Tests dans un navigateur : appli, réglages et pages OK, aucune erreur ; fonctions serveur vérifiées pour la syntaxe uniquement (pas d'environnement Deno ici).

## Reste à faire pour finir la phase 2
0. ~~Confirmation de « Restaurer » sur Android~~ ✅ validée le 24/11 ; reste « Sauvegarder » / « Restaurer » sur iPhone.
1. Tester un vrai rappel appli fermée **sur iPhone** (Android OK). En cas de souci : Supabase → Edge Functions → `tda-envoi` → Logs.
0 bis. Sur Xiaomi (MIUI) : Chrome en démarrage automatique, batterie « Aucune restriction », notifications autorisées pour Chrome et TDA ; vérifier avec le bouton de test, appli fermée.
1 bis. Tester une tâche récurrente sur téléphone (ex. rappel quotidien) pendant 2–3 jours, appli fermée.
2. Relire `confidentialite.html` et `mentions-legales.html` (**et y retirer les mentions TDA/TDAH**, 28/11), et choisir un contact plus simple que GitHub pour les testeurs (email, formulaire).
3. ~~Plus tard : choisir la plateforme de don.~~ → Tipeee (28/11), à rendre conforme aux règles des stores.

## Appli Android : reste à faire
- **Signature (24/11, 21 h 30)** : deux APK successifs ont été refusés (« package en conflit ») alors que GitHub restaurait bien la clé : l'outil de fabrication ne signait sans doute pas avec elle. Désormais `android.yml` signe lui-même l'APK (`apksigner`) avec la clé du cache et affiche son empreinte dans le journal : **SHA-256 `73b12cf5…2e98ea`**. Si une fabrication affiche une autre empreinte, la clé a changé. Dernière réinstallation faite le 24/11 à 22 h (installation et logo OK). **Mise à jour par-dessus testée le 24/11 à 22 h 25 : la version 1.14 (même empreinte) s'est installée sans désinstaller, tâches conservées.** ✅
- Nouvelle icône vérifiée sur le Xiaomi le 24/11 ✅
- APK installé sur le Xiaomi ✅ ; reste à vérifier les rappels réels appli fermée sur 2 à 3 jours (tâche simple, médicament quotidien).
- **Clé de signature permanente en place (24/11, 21 h 50)** : secret GitHub `ANDROID_KEYSTORE_BASE64` = la clé déjà utilisée (empreinte `73b12cf5…2e98ea`, aucune réinstallation). Vérifié : fabrication 1.12 signée avec la clé permanente. Le fichier `tda-android.keystore` est rangé en lieu sûr par le porteur du projet, hors GitHub et hors du dossier du projet ; les fichiers intermédiaires (base64, zip chiffré) sont supprimés. La garde hebdomadaire du cache (`garder-cle.yml`) est supprimée. Recréer le secret à partir du fichier : voir DEPLOIEMENT.md.
- Mises à jour : pas de bandeau « nouvelle version » (décision du 24/11) ; pendant les tests, il retélécharge l'APK lui-même et prévient les testeurs ; mise à jour automatique une fois sur le Play Store.
- 28/11 : nom sous l'icône « TDA » à remplacer par le nouveau nom court (sans TDA/TDAH).

## Appli iPhone de test, sans Mac (piste du 24/11)
- **Principe** : ajouter la plateforme iOS au projet Capacitor existant ; rappels par notifications locales (même code que `js/natif.js`), sans Chrome ni serveur. Fabrication sur une machine macOS de GitHub Actions (gratuite, dépôt public), dans un futur `.github/workflows/ios.yml`.
- **Option retenue pour le test : TestFlight** (compte développeur Apple ≈ 99 €/an, réutilisé pour l'App Store en phase 4). GitHub envoie la version à Apple via une clé d'API App Store Connect ; les testeuses installent l'appli TestFlight puis TDA. Chaque version expire 90 jours après l'envoi.
  - Test limité aux psychologues de Learnhavior. Piste : les ajouter comme utilisatrices de l'équipe App Store Connect (testeuses « internes », 100 max) → pas de validation Beta App Review d'Apple. Sinon, testeuses « externes » (e-mail ou lien), mais chaque version passe d'abord la validation d'Apple.
  - Tout se règle depuis Windows (inscription Apple, création de l'appli, clés).
- **Note — option gratuite : Sideloadly (Windows)** : GitHub fabrique l'appli non signée (.ipa), Sideloadly la signe avec un identifiant Apple gratuit et l'installe sur un iPhone branché en USB au PC. Notifications locales OK. Limites : réinstallation tous les 7 jours, 3 applis max par identifiant, iPhone physiquement branché → bon pour un essai perso, pas pour des testeurs.
- **À faire** : plan en 5 points avant de commencer (iOS dans Capacitor, `ios.yml`, clés Apple, premier envoi TestFlight, test d'un rappel appli fermée sur iPhone).
- **À prévoir sur iPhone (29/11)** : déverrouillage par **Face ID** (et Touch ID) pour le verrou de l'appli (retiré sur Android, où le visage n'est pas prêté aux applis) ; widget (WidgetKit).

## Décision à prendre : rappels fiables sur TOUS les téléphones (en cours : appli Android, puis iPhone)
Le push web dépend du bon accord entre Chrome et le système, et ce n'est pas le cas partout (Xiaomi). Pistes universelles :
1. **« Ajouter à mon agenda »** : exporter les rappels importants (médicaments, anniversaires, factures) vers l'agenda du téléphone (fichier .ics, avec répétition et alarme). C'est le système qui sonne, sans Chrome ni serveur, sur Android comme sur iPhone. Limite : modifier une tâche dans TDA ne met pas à jour l'agenda (sauf à réexporter).
2. **Appli native (phase 4 avancée)** : Capacitor + Firebase Cloud Messaging et notifications locales planifiées par le système. C'est la solution la plus fiable ; pour iPhone, voir la section « Appli iPhone de test, sans Mac ».

## 💡 Idées possibles (rien de décidé, à discuter avec Learnhavior avant tout code)
_Voir aussi `IDEES-AUTRES-APPLIS.md` (projet Claude) : capture express / boîte « À trier », relances limitées, re-découper une étape, pièges à éviter._

### Idée n° 1 — La voix, pour les personnes qui ont du mal à écrire ou à lire (25/11) — ✅ **CONFIRMÉE par Learnhavior le 28/11**
**Faisable**, en 4 niveaux du plus simple au plus ambitieux (ordre conseillé : 1 → 2 → 3 → 4) :
1. **Sans code, tout de suite** : le micro du clavier (Gboard, clavier iPhone) dicte dans n'importe quel champ de l'appli ; le téléphone sait lire l'écran (Android : « Sélectionner pour prononcer » ; iPhone : « Énoncer l'écran »). → Simplement l'expliquer dans `aide.html`.
2. **Lecture à voix haute dans l'appli** (bouton 🔊 sur une tâche, sur la carte « Maintenant », lecture des étapes une à une) : **facile**. Version web : `speechSynthesis` (voix françaises du téléphone, hors ligne, gratuit). Applis Android / iPhone (Capacitor) : extension `@capacitor-community/text-to-speech`.
3. **Dictée dans l'appli** (bouton 🎤 qui remplit le titre et les étapes) : **moyen**. Version web : marche dans Chrome Android ; sur iPhone, marche dans Safari mais pas dans la version web installée à l'écran d'accueil (sans gravité : l'iPhone passe par l'appli native). Applis Capacitor : la reconnaissance du navigateur n'existe pas dans la vue web → extension `@capacitor-community/speech-recognition`.
4. **Vraies commandes vocales** (« Ajoute appeler le médecin demain à 10 h ») : **plus long**. Sans IA en ligne (les tâches restent sur l'appareil) : reconnaître quelques tournures courantes (aujourd'hui, demain, lundi, à 10 h, dans 2 h, urgent…), puis ouvrir le formulaire prérempli pour vérification avant d'enregistrer.
- Confidentialité : sur Android, la reconnaissance peut envoyer la voix aux serveurs de Google (préférer le mode hors ligne quand il est disponible) ; sur iPhone, reconnaissance possible sur l'appareil. À indiquer dans `confidentialite.html`.
- Limite : une notification ne se lit pas toute seule à voix haute appli fermée ; seul l'assistant du téléphone peut lire les notifications.
- Plan en 5 points ; nouveau fichier `js/voix.js` (une responsabilité), réglages dans `js/config.js`. Conseil : niveaux 1 et 2 d'abord (peu d'effort, vrai gain).

### Idée possible n° 2 — Rendre les tâches ludiques : jeu et récompenses (25/11)
**Idée de Max** : chaque tâche accomplie rapporte des points qui servent à **construire son chez-soi** (pièces, meubles, déco à débloquer). Avantage : ça s'enrichit sans jamais rien perdre.
- **Existant comparable** : Splitti (un « monde / chez-soi » qui se construit avec les tâches finies), Finch (animal virtuel à soigner en faisant ses tâches), Habitica (jeu de rôle). L'idée tient donc la route.
- **Autres univers possibles** :
  - 🌱 **Jardin** : chaque tâche fait pousser une plante ; une tâche difficile = une fleur rare. Apaisant, ~~cohérent avec le galet pêche du logo~~ **très cohérent avec le nouveau thème vert pastel (28/11)**.
  - 🐾 **Compagnon** : un petit animal qui grandit et gagne des accessoires. Règle impérative : **ne jamais le rendre triste ou malade** si on ne fait rien (culpabilité).
  - 🗺️ **Voyage** : chaque tâche fait avancer sur une carte et découvrir un nouveau lieu.
  - 🎁 **Surprises à collectionner** (cartes, autocollants) : récompense parfois inattendue, particulièrement motivante avec un TDAH.
  - **Au choix de la personne** : les mêmes points achètent des éléments pour la maison OU le jardin, etc.
- **Pièges à éviter (spécifiques TDAH)** :
  - **On ne perd jamais rien** : pas de maison qui se dégrade, pas de points retirés.
  - **Pas de séries (« streaks ») ni de classement** : un jour manqué → honte → abandon de l'appli.
  - **L'effet de nouveauté s'use** (constaté chez Joon au bout de 4 à 8 semaines) → ajouter régulièrement des objets nouveaux (de saison).
  - **Récompenser ce qui coûte vraiment** : démarrer une tâche, cocher une étape, faire une tâche peu agréable ou importante (case ②) rapporte plus qu'une tâche facile.
  - **Points pour les tâches faites, pas créées** (sinon on ajoute des tâches bidon) ; plafond quotidien éventuel.
  - **Désactivable** dans ⚙️ : certains adultes trouveront ça infantilisant.
- **Faisabilité** : code simple, tout sur le téléphone (nouveau fichier `js/jeu.js`, réglages dans `js/config.js`). Le vrai travail est **le dessin** des éléments → démarrer avec des émojis pour tester l'idée auprès des psychologues, puis faire dessiner un vrai univers si elle plaît.
- Si retenue : choisir l'univers avec Learnhavior ; plan en 5 points.

### Idée n° 3 — Nom et adresse de l'appli (24/11) — **mise à jour 28/11**
- **28/11 (Learnhavior)** : nom pressenti **« Tout Dans l'Agend'Havior »**, en pourparlers avec **« Tout Dans l'Agenda by LearnHavior »**. **Aucune mention de TDA ni de TDAH** nulle part (risque de « promesse de traitement »). Le nom court « TDAH » sous l'icône est donc **abandonné** ; nouveau nom court à trouver. L'ajout d'un onglet Agenda rend le mot « agenda » désormais cohérent.
- Historique (25/11) : « Tout Dans l'App'Havior » ou « Tout Dans l'Agend'Havior », initiales « TDAH » ; ancienne piste « TDA(H) - Tout Dans l'Appli (Hyperfocus !) ». Vérifier que le nom retenu est libre (stores, INPI). Le nom est centralisé dans `TDA.config.NOM`.
- ~~Nom court sous l'icône : « TDAH » (décision de Max, 25/11).~~ → abandonné le 28/11.
- ~~Version discrète au choix (nom court « Hyperfocus ! »)~~ → sans objet si le nom ne mentionne plus de pathologie.
- **Ne pas renommer le dépôt GitHub** : GitHub ne redirige pas l'adresse GitHub Pages après un renommage (applis installées et abonnements cassés). Solution recommandée par GitHub : **un nom de domaine à soi** (≈ 10 €/an), neutre (indépendant du nom final), pris avant d'élargir les tests et avant la phase 4. Ce déménagement unique demandera Exporter/Importer (surtout iPhone) et la réactivation des rappels. Le domaine servira aussi à la page de partage (point 7 du retour) et à la page Tipeee / coûts.

### Idée possible n° 4 — Widget d'écran d'accueil (25/11)
- **Idée de Max** : un widget de 3 cases de large × 2 de haut (redimensionnable) qui affiche le **nom complet** de l'appli ~~(confidentialité : seul « TDAH » est sous l'icône)~~ et la **tâche « Maintenant »** (priorité, échéance, étape suivante) ; toucher le widget ouvre l'appli.
- **Faisable sur Android** (appli Capacitor seulement, pas la version web) : widget natif (petit fichier Kotlin + mise en page XML, rangés dans `android-ressources/` et copiés par `android.yml`) = première exception à « HTML/CSS/JS nus ». L'appli enregistre la tâche « Maintenant » à chaque `afficher()` (via `js/natif.js`), le widget la relit. Android ne rafraîchit un widget qu'environ toutes les 30 min : à jour après chaque passage dans l'appli et chaque rappel, mais un changement de « moment » peut mettre jusqu'à 30 min à apparaître.
- **Confidentialité** : réglage « Masquer les titres dans le widget » (« 1 tâche à faire maintenant »), comme l'option des notifications.
- **iPhone** : possible plus tard (WidgetKit, Swift), une fois l'appli TestFlight en place.
- Bouton « C'est fait » sur le widget : 2ᵉ temps.
- **Décision de Max (25/11)** : attendre l'avis de Learnhavior (question 22 du questionnaire ; pas encore de réponse au 28/11). Si retenue : plan en 5 points (enregistrer la tâche, widget 3 × 2, réglage masquer, fabrication APK, test sur le Xiaomi) ; environ une session.

## À valider avec Learnhavior (3 psychologues, dont Sandra)
_Envoi prévu le 25/11 : mail avec les questions + `learnhavior/TDA-questions-Learnhavior.xlsx` (23 questions, une colonne par psychologue) + `learnhavior/TDA-presentation-Learnhavior.pdf` (6 pages, captures, fait/testé, idées), dans le dossier local du projet. Remplace l'ancien tableau en ligne (https://claude.ai/artifact/NfwuV8XGJ5onk4R1PxPnoB)._
_**28/11 : premier retour reçu** (voir section en haut). Réglés : couleurs (vert pastel), voix (oui), comptes sans e-mail (oui, pseudonyme + clé), nom (en cours). Les autres questions restent ouvertes._

**Nouvelles questions (28/11)**
- Nom définitif : « Tout Dans l'Agend'Havior » ou « Tout Dans l'Agenda by LearnHavior » ? Nom court sous l'icône ?
- Logo : garder le τ et le décliner en vert pastel ?
- ~~Learnhavior est-elle une association ?~~ → non, branche commerciale de Psyhavior (28/11). Reste : compte développeur Apple / Google au nom de Psyhavior ? (nécessaire pour encaisser ventes et pourboires ; Apple demande un numéro D-U-N-S pour un compte d'entreprise).
- Prix : 1,99 € confirmé, ou 2,99 € ?
- Cycle : quelles données exactement leur seraient utiles (phases seules, ou aussi énergie / concentration / humeur au quotidien) ? Sous quelle forme les montrer en séance (résumé, export) ?
- Cycle : formulation des notifications (discrètes sur l'écran verrouillé) ; fréquence des questions « Es-tu dans cette phase ? ».
- Partage : quoi partager par défaut (tâches oui, cycle non ?) ; durée de validité d'un lien.
- Clé perdue : quel kit de secours est acceptable pour leur public (clé imprimée, QR code, fichier) ?

**Questions encore ouvertes (25/11)**
- Le logo (τ dans un galet, dans le style Psy'Havior / Learn'Havior) : leur accord pour reprendre ce code visuel. ~~Couleurs pêche à confirmer~~ → vert pastel (28/11).
- Le rappel de sauvegarde : fréquence (14 jours) et formulation, pour ne pas culpabiliser.
- Phase 3 — récupération d'un compte chiffré : quels moyens proposer, sachant que ce public perd facilement les codes ? Code de récupération à l'inscription, clé dans le fichier de sauvegarde, autre appareil connecté, contact de confiance (proche, aidant), ou plusieurs cumulés.
- Phase 3 — comment expliquer simplement que, sans aucun de ces moyens, les tâches sont perdues (prix d'une confidentialité réelle) ?
- ~~Phase 3 — comptes sans e-mail (pseudonyme seul) : acceptable pour le public ?~~ → oui (28/11).
- L'ordre des cases et les seuils d'urgence automatique (3 jours ; 2 h à rendre dans 7 jours).
- « Nouveau » : la durée (48 h) et son poids faible (+3).
- « Pas maintenant » (60 min) : faut-il limiter les reports ?
- La case ④ : proposer activement de la supprimer ?
- Relancer un rappel quand la tâche n'est toujours pas faite ? Si oui, combien de relances au maximum et à quel intervalle (piste : 2 ou 3, puis silence) ?
- Comment montrer une tâche en retard sans culpabiliser ?
- Boîte « À trier » (noter vite, trier plus tard) : utile ? Contredit-elle le rappel obligatoire, ou rappel automatique « trier ma boîte » ?
- Tâches récurrentes : affichage 30 min avant le rappel, est-ce le bon délai ? Faut-il signaler les prises de médicament oubliées (aujourd'hui on passe simplement à la suivante, sans compter les oublis) ?
- Les modèles de l'assistant : la liste convient-elle ? D'autres à ajouter (rendez-vous de suivi, routine du matin / du soir, pause, s'hydrater…) ?
- Médicament : une tâche par prise (« Prendre X (1/3 · 8h) »). Est-ce lisible, ou vaut-il mieux une seule tâche avec plusieurs heures ?
- Imposer le découpage en étapes au-delà d'une certaine durée ?
- Voix (confirmée) : lecture seulement à la demande (bouton 🔊), ou aussi automatique (ex. à l'arrivée d'un rappel, appli ouverte) ?
- Idée jeu : quel univers (chez-soi, jardin, compagnon, voyage, collection) ? Risque d'infantiliser ou de culpabiliser ? Récompenser davantage le fait de démarrer une tâche que de la finir ?
- Idée widget : utile ? Masquer le titre de la tâche par défaut ou au choix ?
- Test iPhone : qui a un iPhone parmi elles, et l'identifiant Apple (e-mail) de chacune pour l'invitation TestFlight.

## Phases suivantes
- **Phase 3 — comptes avec chiffrement de bout en bout** (**décidée le 28/11** : comptes par clé protégée + pseudonyme, sans e-mail) : synchronisation entre appareils + copie de secours, en ne remplaçant que `js/stockage.js`. Les tâches sont chiffrées SUR le téléphone : le serveur ne stocke qu'un bloc illisible (objectif : impossibilité pour nous de voir les données, mais restauration possible si la personne perd son téléphone). RGPD renforcé, page de confidentialité à revoir (données du cycle = données de santé).
  - Décision du 24/11 : la « pré-3 » (sauvegarde automatique chiffrée) est fusionnée ici.
  - Écartés pour la sauvegarde : e-mail (serveur qui lit les tâches, adresse à stocker, spam, coût) ; Google Drive (validation Google, reconnexions, exclut les non-Google).
  - Récupération si clé perdue : un formulaire anonyme ne peut pas prouver qui est la personne, et sans clé personne ne peut déchiffrer → il faut un moyen de secours gardé par la personne (kit de secours, choix à faire avec Learnhavior). Garder la sauvegarde fichier en parallèle. Piste : passkeys.
  - Partage en lecture seule (28/11) : lien avec clé de lecture après le `#`, page web qui déchiffre dans le navigateur, révocable.
  - À faire : plan en 5 points avant de commencer.
- **Phase 4 — stores** : Android via PWABuilder ou Bubblewrap (environ 25 $ une seule fois) ; iPhone via Capacitor + TestFlight puis App Store (compte développeur Apple, environ 99 $ par an ; pas besoin de Mac grâce à GitHub Actions). **Appli payante 1,99 €** ; don conforme aux règles Apple / Google (achat intégré « pourboire » ou statut d'association). Fiche store sans aucune mention de pathologie.
