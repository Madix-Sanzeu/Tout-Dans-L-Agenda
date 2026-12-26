/* =====================================================================
   app.js — LE CHEF D'ORCHESTRE
   ---------------------------------------------------------------------
   Ce fichier lance l'appli :
   1. il charge les données (stockage.js) dans l'état (ecran-commun.js) ;
   2. il branche les boutons de chaque écran (fichiers « ecran-… ») ;
   3. il vérifie les rappels régulièrement (tic → rappels.js) ;
   4. il redessine l'écran (ecran-liste.js, afficher).

   Règle d'or de l'appli : à chaque modification des données, on
   appelle "sauverEtAfficher()". L'écran est entièrement redessiné à
   partir des données : il ne peut donc jamais être "désynchronisé".

   Carte des fichiers de l'écran :
   - ecran-commun.js     : l'état, les raccourcis, le bandeau, les dates lisibles
   - ecran-liste.js      : l'onglet Tâches (liste, C'est fait, Pas maintenant…)
   - ecran-adaptation.js : « On l'adapte ? » et l'onglet 🤝 Ensemble
   - ecran-formulaire.js : ajouter / modifier une tâche
   - ecran-assistant.js  : l'assistant « Rappel récurrent »
   - ecran-agenda.js     : l'onglet Agenda et le suivi du cycle
   - ecran-reglages.js   : ⚙️ accueil à tuiles + une page par sujet
   - ecran-vacances.js   : les vacances (⚙️, départ, retour, « En pause »)
   - ecran-sauvegarde.js : sauvegarder / restaurer
   - exemples.js         : les tâches d'exemple
   ===================================================================== */

window.TDA = window.TDA || {};

TDA.app = (function () {

  // Le socle commun (état, raccourcis, petits outils d'affichage) : voir ecran-commun.js
  const { $, afficherBandeau, etat } = TDA.ecran;


  /* ------------------------------------------------------------------
     7. LE DÉMARRAGE
     ------------------------------------------------------------------ */

  // Chaque écran branche ses propres boutons (fonction brancher de chaque fichier « ecran-… »).
  function brancherEvenements() {
    [TDA.ecranListe, TDA.ecranAdaptation, TDA.ecranFormulaire, TDA.ecranAssistant, TDA.ecranReglages, TDA.ecranVacances, TDA.ecranSauvegarde, TDA.ecranAgenda]
      .forEach(ecran => ecran.brancher());

    // Quand on revient sur l'appli (onglet ou téléphone rallumé) : on rafraîchit.
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) return;
      tic();
      TDA.ecranReglages.verifierRappels(); // retour dans l'appli : on revérifie les rappels
      TDA.ecranListe.appliquerActionsNotification(); // boutons appuyés sur la notification pendant l'absence
    });
  }

  // Exécuté régulièrement : rappels + changement de moment de vie.
  function tic() {
    const rattrape = TDA.ecranListe.rattraperRecurrentes();
    const sonne = TDA.rappels.verifierArrives(etat.taches, new Date(), texte => afficherBandeau(texte), etat.moments, etat.vacances);
    if (rattrape) TDA.natif.planifier(etat.taches);   // nouvelles dates → reprogrammées
    if (rattrape || sonne) TDA.stockage.ecrireTaches(etat.taches);
    TDA.ecranListe.afficher();
  }

  // Affiche la version de l'appli en bas de page (ex. « Version 1.27 · tda-v33 »).
  // VERSION est dans config.js ; VERSION_APK y est écrit par GitHub (android.yml).
  function afficherVersion() {
    const C = TDA.config;
    $('version-appli').textContent = 'Version ' + (C.VERSION_APK ? C.VERSION_APK + ' · ' : '') + C.VERSION;
  }

  function demarrer() {
    // En tout premier : si le verrouillage est activé, l'écran de verrouillage
    // couvre l'appli avant même que les tâches soient dessinées.
    TDA.verrou.demarrer();
    etat.taches = TDA.stockage.lireTaches();
    etat.moments = TDA.stockage.lireMoments();
    etat.vacances = TDA.stockage.lireVacances();
    etat.cycle = TDA.stockage.lireCycle();
    etat.reglages = TDA.stockage.lireReglages();
    afficherVersion();

    $('lien-avis').href = TDA.config.LIEN_AVIS;
    // Au démarrage : vérifie que les rappels peuvent sonner, et les reprogramme.
    TDA.ecranReglages.verifierRappels();

    if (TDA.config.LIEN_DON) {
      $('lien-don').href = TDA.config.LIEN_DON;
      $('lien-don').hidden = false;
    }

    brancherEvenements();
    tic();
    // Boutons « Je commence » / « C'est fait » appuyés sur la notification
    // « tâche du moment » pendant que l'appli était fermée (Android).
    TDA.ecranListe.appliquerActionsNotification();
    setInterval(tic, TDA.config.INTERVALLE_RAPPELS_MS);

    // Protection des données : on demande au système de ne pas les effacer
    // de lui-même, et on propose une sauvegarde si la dernière est ancienne.
    TDA.stockage.demanderPersistance();
    setTimeout(TDA.ecranSauvegarde.proposerSauvegarde, TDA.config.PROPOSER_SAUVEGARDE_APRES_MS); // un peu après, pour ne pas tout montrer d'un coup
  }

  // On lance tout quand la page est prête.
  document.addEventListener('DOMContentLoaded', demarrer);

  return {};
})();
