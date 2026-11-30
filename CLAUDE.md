# TDA — Tout Dans l'Agenda

Appli de gestion de tâches pour téléphone (Android, iPhone plus tard), conçue avec Learnhavior (3 psychologues). Le porteur du projet débute en code : il doit pouvoir lire et modifier seul.

## Règles durables
- **Tout reste sur le téléphone** : aucun serveur, aucun compte, aucun outil de statistiques ni de rapport de plantage, aucune publicité (exemption domestique RGPD, voir RELAIS.md). Plus de version web de l'appli.
- HTML/CSS/JavaScript « nus », sans framework ni étape de compilation, emballés en appli Android par Capacitor. Scripts classiques (pas de modules ES), pour que `index.html` s'ouvre aussi par double-clic pour un essai.
- Code, noms de variables et commentaires **en français**, avec des commentaires pédagogiques.
- Un fichier JS = une responsabilité ; tout ce qui se règle est dans `js/config.js`.
- On modifie les données puis on redessine avec `afficher()` ; jamais de modification de l'écran « à la main ».
- Le stockage passe uniquement par `js/stockage.js`.
- Tout ce qui parle à Android passe par `js/natif.js` ; l'appli doit rester utilisable dans un navigateur (essai) sans lui.
- Après tout changement de l'appli, augmenter `VERSION` dans `js/config.js`.
- Déploiement : APK fabriqué par GitHub Actions (`android.yml`) ; site public = pages fixes sans données (`pages.yml`) ; voir `DEPLOIEMENT.md`.
- Nom de l'appli provisoire (changement prévu) : ne pas l'écrire en dur dans le JS (utiliser `TDA.config.NOM`) ; ne jamais changer `appId`.
- Mettre à jour `GUIDE.md` quand l'architecture change et `RELAIS.md` à la fin de chaque session.
- Plan en 5 points avant les gros changements ; une phase = une session.
