# Tout Dans l'Agenda (TDA)

Une appli pour téléphone, simple, pour organiser ses tâches au quotidien, conçue avec Learnhavior (3 psychologues).

- Une seule tâche mise en avant : « Maintenant ».
- Tri automatique selon la matrice d'Eisenhower, d'après l'article [« Comment prioriser ses tâches avec un TDAH »](https://le-tdah-au-quotidien.com/comment-prioriser-ses-taches-avec-un-tdah/).
- Moments de vie (travail, perso…), agenda, widget, rappels même appli fermée.
- **Tout reste sur le téléphone** : aucun serveur, aucun compte.

👉 Version de test Android : [TDA.apk](https://github.com/Madix-Sanzeu/Tout-Dans-L-Agenda/releases/download/apk/TDA.apk) (voir [aide.html](aide.html)).

Documentation : [AGENTS.md](AGENTS.md) (commandes, règles, vérification régulière — à lire en premier, humain ou IA), [GUIDE.md](GUIDE.md) (fonctionnement du code), [DEPLOIEMENT.md](DEPLOIEMENT.md) (fabrication de l'APK, site public), [RELAIS.md](RELAIS.md) (avancement).

## Carte rapide

| Dossier / fichier | Rôle |
|---|---|
| `index.html`, `css/style.css` | La page et son apparence |
| `js/config.js` | ⭐ Tous les réglages |
| `js/outils.js`, `priorite.js`, `recurrence.js`, `rappels.js`, `moments.js`, `cycle.js`, `agenda.js`, `modeles.js` | Les **calculs** (sans écran, testés) |
| `js/stockage.js`, `js/natif.js`, `js/verrou.js` | Données sur le téléphone, liens avec Android, verrouillage |
| `js/ecran-*.js`, `js/exemples.js` | L'**écran** : un fichier par écran (liste, formulaire, assistant, agenda, réglages, sauvegarde, développement) |
| `js/app.js` | Le démarrage |
| `tests/`, `eslint.config.js` | Tests automatiques et vérificateur (lancés par GitHub à chaque envoi) |
| `android-ressources/` | Outils Android en Java (widget, empreinte…) et icônes |
| `.github/workflows/` | APK, site public, vérification du code |

![Vérification du code](https://github.com/Madix-Sanzeu/Tout-Dans-L-Agenda/actions/workflows/verification.yml/badge.svg)

_Tout Dans l'Agenda n'est pas un dispositif médical et ne remplace pas l'accompagnement d'un professionnel de santé._
