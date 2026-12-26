# AGENTS.md — Tout Dans l'Agenda (TDA)

Mode d'emploi du dépôt pour **un humain comme pour une IA**. Court exprès : le fonctionnement détaillé est dans `GUIDE.md`, l'avancement dans `RELAIS.md`, la fabrication de l'APK dans `DEPLOIEMENT.md`.

Appli de tâches pour téléphone (Android ; iPhone plus tard), conçue avec Learnhavior (3 psychologues). Le porteur du projet débute en code : il doit pouvoir **lire et modifier seul**.

## Commandes

| But | Commande | Où |
|---|---|---|
| Essayer l'appli | ouvrir `index.html` dans Chrome (double-clic) | PC |
| Tests des calculs | `node --test tests/*.test.js` (Node 20+, rien à installer) | PC ou session Claude |
| Instantané de l'écran | `npm install --no-save playwright && npx playwright install chromium`, puis `node tests/ecran.js` | idem |
| Vérificateur (ESLint) | `npm install --no-save eslint@10 @eslint/js@10 globals@16 && npx eslint .` | idem |
| Changement voulu de calcul / d'écran | relancer avec `MAJ_INSTANTANES=1` devant, puis **relire la différence** (`git diff tests/instantanes`) | idem |
| Tout vérifier sans rien installer | GitHub → Actions → « Vérification du code » → Run workflow | GitHub |
| Fabriquer l'APK | automatique à chaque envoi sur `main` (`android.yml`) | GitHub |

Les tests tournent à l'heure de Paris (`TZ=Europe/Paris`, fixé dans les fichiers de test).

## Règles qu'on ne devine pas

- **Tout reste sur le téléphone** : aucun serveur, aucun compte, aucun outil de statistiques ni de rapport de plantage, aucune publicité (exemption domestique RGPD, voir `RELAIS.md`). Plus de version web de l'appli.
- HTML/CSS/JavaScript « nus », sans framework ni compilation, emballés par Capacitor. **Scripts classiques** (pas de modules ES) : `index.html` doit s'ouvrir par double-clic. Leur **ordre** en bas de `index.html` compte.
- Tout est rangé dans le tiroir global `TDA` (`TDA.config`, `TDA.ecranListe`…). Un nouveau fichier JS = l'ajouter dans `index.html` (et dans `tests/charger.js` si c'est un fichier de calcul).
- Après tout changement de l'appli : augmenter `VERSION` dans `js/config.js` (affichée en bas de l'appli).
- Le nom de l'appli est provisoire : jamais en dur dans le JS (`TDA.config.NOM`). Ne **jamais** changer `appId` (`capacitor.config.json`) ni la clé de signature.
- Tutoiement dans l'appli (ton pro et amical) ; aucune mention de TDA/TDAH ni de pathologie visible (chantier en cours) ; jamais d'orange ni de jaune dans les nouvelles couleurs.
- Plan en 5 points avant les gros changements ; une étape = une session ; `RELAIS.md` à jour à la fin de chaque session.

## Règles d'écriture du code

1. **Un fichier = un rôle.** Fichiers de **calcul** (`priorite`, `recurrence`, `rappels`, `cycle`, `agenda`, `moments`, `modeles`, `programme`, `adaptation`, `vacances`, `outils`) : jamais d'accès à l'écran ni au stockage → testables seuls. Fichiers **`ecran-…`** : l'affichage et les clics d'un écran, chacun branche ses boutons dans sa fonction `brancher()`.
2. **Les données d'abord, l'écran ensuite** : on modifie `etat`, puis `sauverEtAfficher()` ; jamais de modification de l'écran « à la main ».
3. **Le stockage passe uniquement par `js/stockage.js`** ; tout ce qui parle à Android, uniquement par `js/natif.js` (l'appli doit marcher sans lui dans un navigateur).
4. **Tout ce qui se règle est dans `js/config.js`** (délais, seuils, textes répétés, couleurs). Les couleurs passent au CSS par une variable (`style="--c:…"`), le reste de l'apparence est dans `css/style.css`.
5. **Pas de doublon** : un petit outil utile à plusieurs fichiers va dans `js/outils.js` (calcul) ou `js/ecran-commun.js` (écran).
6. **Fonctions courtes** (≈ 40 lignes max, une seule chose) et **noms français explicites** (`sauverEtAfficher`, `restaurerDepuisFichier`).
7. **Commentaires qui expliquent le pourquoi**, en français, pédagogiques.
8. **On ne remanie pas sans filet** : tests verts avant ET après, un commit par petite étape.

## Pièges connus

- **Widget sur Xiaomi (MIUI)** : le lanceur ignore `targetCellWidth` et se fie à `minWidth` ; après un changement de taille, il garde l'ancienne **jusqu'au redémarrage du téléphone**.
- **Signature de l'APK** : empreinte SHA-256 `73b12cf5…2e98ea` dans le journal de `android.yml` ; une autre empreinte = ne pas distribuer (voir `DEPLOIEMENT.md`).
- La **publication** de l'APK peut échouer ponctuellement (« HTTP 403: Resource not accessible by integration », vu une fois le 01/12/2026, l'APK était pourtant fabriquée) : le lien de téléchargement disparaît alors jusqu'au passage suivant → Actions → « Appli Android (APK) » → Run workflow.
- Un envoi qui ne touche que la doc, `tests/` ou `pages/` ne refabrique pas l'APK (`paths-ignore` dans `android.yml`).
- `tests/ecran.js` fige l'heure (30/11/2026 10 h) et le hasard : un écran qui dépend de l'heure réelle ou de `Math.random` ailleurs que dans `nouvelId` cassera l'instantané.
- **Android 14 et plus : une notification « fixe » (`ongoing`) se balaie quand même** (règle de Google ; elle ne reste fixe qu'écran verrouillé, et pour les appels / médias). On ne peut pas l'interdire : `TacheDuMomentTDA.java` la fait revenir (délai réglable dans ⚙️).
- **Appli fermée, aucun JavaScript ne tourne** : tout ce qui doit changer appli fermée est calculé d'avance (`js/programme.js`) puis joué par Java (`TacheDuMomentTDA.java`, alarmes Android). Java ne doit pas recalculer les priorités : une seule logique, en JavaScript, testée.
- **Une seule notification** (depuis tda-v51) : les rappels des tâches passent par `TacheDuMomentTDA.java` (programme `rappels`), pas par le plugin. Ne pas les reprogrammer dans `natif.js` (sinon ils s'empileraient de nouveau). Le plugin `@capacitor/local-notifications` ne sert plus qu'aux questions du cycle, au rappel de l'onglet 🤝 et à la notification de test ; ses boutons ouvrent toujours l'appli.
- La page **⚙️ → 🛠 Développement** (`js/ecran-developpement.js`, blocs « DÉVELOPPEMENT » de `index.html`) est réservée aux tests : n'y mettre que des outils de test, et rien dont l'appli dépend (elle sera retirée, voir `DEPLOIEMENT.md`).
- Une tâche avec le champ `aide` (onglet 🤝 Ensemble) est **hors de la liste du moment** : tout nouveau calcul de « ce qu'il faut faire maintenant » doit l'exclure comme `repartirTaches` (`ecran-liste.js`) et `tachesDuMoment` (`programme.js`).
- **Vacances** : tout nouveau calcul ou affichage de « ce qu'il faut faire maintenant », et tout nouveau rappel, doit exclure les tâches en pause (`TDA.vacances.estEnPause`). Un médicament (champ `medicament`) n'est **jamais** en pause. Tout changement d'une période passe par `enregistrerVacances()` (`ecran-vacances.js`) : `natif.js` relit les périodes dans le stockage.
- `pages/sw.js` efface l'ancienne version web chez ceux qui l'avaient : à supprimer dans quelques mois.
- **Widget figé ou vide sur Xiaomi (HyperOS)** : souvent l'écran d'accueil qui ne prend plus les mises à jour (12/12 : réglé par un simple redémarrage du téléphone). Avant de toucher au code, regarder ⚙️ → 🛠 Développement → « 🧩 Widget » (dernier dessin réussi, dernier souci) : si l'appli dessine sans souci, faire redémarrer le téléphone.
- **Aide « 🛟 Un souci ? »** (`aide.html`, lien « Aide » en bas de l'appli) : chaque souci réglé sur un téléphone (côté réglages ou téléphone, sans changement de code) y ajoute une question `<details>` avec sa solution simple, au tutoiement (demande de Max, 12/12).

## Procédure de vérification régulière du bon état du code

**1. Automatique — chaque envoi et chaque lundi matin** (`.github/workflows/verification.yml`)
ESLint + tests des calculs + instantané de l'écran. En cas de ❌, GitHub envoie un e-mail : ne rien publier avant de l'avoir corrigé.

**2. À la fin de chaque chantier (avant la nouvelle APK)**
- [ ] « Vérification du code » ✅ sur le dernier envoi.
- [ ] Instantanés réenregistrés seulement pour un changement **voulu**, différence relue.
- [ ] `VERSION` augmentée ; nouvelle APK testée sur le Xiaomi.
- [ ] `GUIDE.md` (carte des fichiers), `AGENTS.md`, `RELAIS.md` à jour.

**3. Contrôle mensuel — automatique, le 1er de chaque mois vers 10 h 45** (tâche programmée de Claude « Contrôle mensuel du code TDA », créée le 30/11/2026). Claude suit la liste ci-dessous **sans modifier le code de l'appli**, note une ligne datée dans `RELAIS.md` et envoie un résumé (✅ ou ⚠️) sur le téléphone de Max. On peut aussi le lancer à la main : « Fais le contrôle mensuel du code (AGENTS.md) ».
- [ ] Le passage du lundi est ✅ (sinon : Actions → Run workflow, puis corriger).
- [ ] **Avertissements ESLint** : pas plus que la référence (**2 au 02/12/2026** : complexité de `htmlChamp` et `htmlMeta`, acceptée car ce sont des listes de cas simples couvertes par les tests ; 4 au 30/11/2026). Tout nouvel avertissement : découper la fonction.
- [ ] **Tailles** : aucun fichier JS au-delà de 500 lignes, aucune fonction au-delà de 60 (ESLint le signale).
- [ ] **Nombres en dur et doublons** apparus depuis le mois dernier → `config.js` ou `outils.js`.
- [ ] **Code mort** : fonctions qui ne servent plus (ESLint signale les variables inutilisées ; vérifier aussi les fonctions exportées).
- [ ] **Docs** : la carte des fichiers de `GUIDE.md` correspond aux fichiers réels ; `RELAIS.md` à jour.
- [ ] **Outils** : avertissements « deprecated » dans les journaux GitHub Actions (versions de Node, d'actions, de Capacitor) → noter la mise à jour dans `RELAIS.md`.
- [ ] **Confidentialité** : aucun appel réseau ajouté dans `js/` (`fetch`, `XMLHttpRequest`, `sendBeacon`, script extérieur).
- [ ] Résultat noté en une ligne dans `RELAIS.md` (date, ✅ ou liste des corrections).
