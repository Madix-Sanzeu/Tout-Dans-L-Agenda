# Fabrication et mise en ligne de TDA

Deux morceaux, fabriqués et publiés automatiquement par GitHub :

| Morceau | Où | Rôle |
|---|---|---|
| L'appli Android (APK) | « Releases » du dépôt GitHub | Ce que les utilisateurs installent |
| Le site public (pages fixes, sans données) | GitHub Pages | Confidentialité et mentions légales (exigées par les stores) |

Il n'y a **aucun serveur** et **plus de version web** de l'appli (décision du 30/11/2026).

---

## 1. L'appli Android (APK)

**Pourquoi une vraie appli.** Les rappels sont programmés par Android lui-même (notifications locales, comme une alarme) : ils sonnent appli fermée, sans Internet et sans serveur. (L'ancienne version web et son serveur de rappels Supabase ont été retirés le 30/11/2026 : tout reste sur le téléphone.)

**Comment.** **Capacitor** emballe nos fichiers HTML, CSS et JS dans une appli Android. Tout ce qui parle à Android est dans `js/natif.js` (rappels, sauvegarde, widget, empreinte). Ouverte dans un navigateur pour un essai, l'appli marche sans ces fonctions.

**Qui fabrique l'APK : GitHub, tout seul.** À chaque envoi sur `main`, le workflow `.github/workflows/android.yml` installe Capacitor, copie l'appli dans `www/` (en y écrivant le numéro de l'APK, `VERSION_APK`), crée le projet Android, fabrique l'APK et le publie ici :

**<https://github.com/Madix-Sanzeu/Tout-Dans-L-Agenda/releases/download/apk/TDA.apk>**

- Suivre une fabrication : onglet **Actions** du dépôt (environ 5 minutes).
- Relancer à la main : **Actions → Appli Android (APK) → Run workflow**.
- Les dossiers `www/`, `android/` et `node_modules/` sont fabriqués à chaque fois : ils ne sont jamais enregistrés dans le dépôt.

**Les fichiers :**
- `capacitor.config.json` : identifiant de l'appli (`io.github.madixsanzeu.tda`, à ne jamais changer une fois l'appli distribuée) et nom affiché sous l'icône (`appName`).
- `package.json` : les outils Capacitor utilisés par GitHub.
- `android-ressources/icones/` : l'icône de l'appli, toute prête à chaque taille d'Android (copiée telle quelle par GitHub).
- `android-ressources/notification/` : les icônes des notifications (petite silhouette blanche du logo pour la barre du haut, `ic_stat_tda.png` en 5 tailles ; logo en couleur dans la notification, `ic_notif_logo.png`). Fabriquées par `logo/fabriquer-icones-notification.py`.

**Clé de signature.** Android n'accepte une mise à jour que si elle est signée avec la même clé que la version installée.
- **Clé permanente en place depuis le 24/11/2026** : elle est rangée dans le secret GitHub `ANDROID_KEYSTORE_BASE64` (Settings → Secrets and variables → Actions). `android.yml` l'utilise et signe lui-même l'APK. Le journal de fabrication affiche « Signature avec la clé permanente (secret GitHub) » et l'empreinte **SHA-256 `73b12cf5…2e98ea`**. Si une fabrication affiche une autre empreinte, quelque chose ne va pas : ne pas distribuer cet APK.
- Le fichier de clé (`tda-android.keystore`, alias `androiddebugkey`, mots de passe `android`, valable jusqu'en 2054) est gardé par le porteur du projet, **hors de GitHub**. Sans lui, impossible de publier une mise à jour si le secret était perdu.
- Pour recréer le secret à partir du fichier, sous Windows : `certutil -encodehex -f tda-android.keystore cle.txt 0x40000001`, puis coller le contenu de `cle.txt` dans le secret.
- **Play Store (plus tard)** : Google gère la clé de signature définitive (« Play App Signing ») ; cette clé servira de clé d'envoi (« upload key »).

**Rappels à la minute près.** L'APK déclare la permission `USE_EXACT_ALARM`, accordée d'office sur Android 13 et plus. ⚠️ Pour une future publication sur le Play Store, Google réserve cette permission aux applis d'agenda ou de réveil : il faudra peut-être passer à `SCHEDULE_EXACT_ALARM`, que la personne accorde elle-même. Le bouton « Autoriser les rappels à la minute près » de ⚙️ est déjà prévu pour ça.

**Distribution.** L'APK s'installe sans store (« sideloading »). En France, c'est libre pour l'instant. Google prévoit d'exiger, d'ici 2027, que les applis installées hors store viennent d'un développeur vérifié (compte gratuit « distribution limitée » pour les usages personnels).

**Avant la version publique : retirer la page « 🛠 Développement » des réglages.** Elle sert aux tests (diagnostic des rappels, données d'essai). Deux façons :
- *Rapide* : `DEVELOPPEMENT: false` dans `js/config.js` (la tuile et la page sont retirées au démarrage ; le code reste dans l'APK).
- *Complète* (conseillée pour les stores) : supprimer `js/ecran-developpement.js` ; dans `index.html`, supprimer sa ligne `<script>` (avec le commentaire « DÉVELOPPEMENT » au-dessus) et les **deux blocs** entre `<!-- DÉVELOPPEMENT (début)` et `<!-- DÉVELOPPEMENT (fin) -->` (la tuile, puis la page) ; supprimer le bloc `DEVELOPPEMENT` de `js/config.js` ; dans `tests/ecran.js`, retirer les 2 étapes « développement » puis réenregistrer l'instantané (`MAJ_INSTANTANES=1`). Rien d'autre ne dépend de cette page (essayé le 03/12/2026 : aucune erreur).

---

## 2. Le site public (GitHub Pages)

Le site ne publie que des **pages fixes, sans aucune donnée** : rien n'y est enregistré ni envoyé. Les stores exigent une adresse publique pour la politique de confidentialité.

**Ce qui est publié** (workflow `.github/workflows/pages.yml`) :
- `pages/index.html` : explique que la version web n'existe plus, avec le lien vers l'appli Android ;
- `pages/sw.js` : efface l'ancienne version web chez les personnes qui l'avaient installée (à supprimer dans quelques mois) ;
- `confidentialite.html`, `mentions-legales.html`, avec `css/style.css` et `icone.svg`.

Adresse : **<https://madix-sanzeu.github.io/Tout-Dans-L-Agenda/>** (puis `confidentialite.html`, `mentions-legales.html`).

**Réglage à faire UNE fois** : sur GitHub, **Settings → Pages → Build and deployment → Source : « GitHub Actions »** (au lieu de « Deploy from a branch »). Tant que ce n'est pas fait, GitHub publie encore tout le dépôt.

**Publier une modification :** automatique à chaque envoi sur `main` qui touche ces fichiers. Relancer à la main : **Actions → Site public (pages fixes) → Run workflow**.

**Numéro de version de l'appli :** augmenter `VERSION` dans `js/config.js` à chaque modification (`tda-v33` → `tda-v34`). Il s'affiche en bas de l'appli avec le numéro de l'APK (« Version 1.27 · tda-v33 »).
