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
   - ecran-formulaire.js : ajouter / modifier une tâche
   - ecran-assistant.js  : l'assistant « Rappel récurrent »
   - ecran-agenda.js     : l'onglet Agenda et le suivi du cycle
   - ecran-reglages.js   : ⚙️ moments de vie, rappels, verrouillage
   - ecran-sauvegarde.js : sauvegarder / restaurer
   - exemples.js         : les tâches d'exemple
   ===================================================================== */

window.TDA = window.TDA || {};

TDA.app = (function () {

  // Le socle commun (état, raccourcis, petits outils d'affichage) : voir ecran-commun.js
  const { $, afficherBandeau, dateHorizon, etat } = TDA.ecran;


  /* ------------------------------------------------------------------
     7. LE DÉMARRAGE
     ------------------------------------------------------------------ */

  function brancherEvenements() {
    $('maintenant').addEventListener('click', TDA.ecranListe.surClicListe);
    $('liste').addEventListener('click', TDA.ecranListe.surClicListe);
    $('liste-reportees').addEventListener('click', TDA.ecranListe.surClicListe);
    $('liste-faites').addEventListener('click', TDA.ecranListe.surClicListe);

    $('bouton-ajouter').addEventListener('click', () => TDA.ecranFormulaire.ouvrirFormulaire());
    $('formulaire-tache').addEventListener('submit', TDA.ecranFormulaire.enregistrerFormulaire);
    $('bouton-annuler').addEventListener('click', () => $('dialogue-tache').close());
    $('bouton-supprimer').addEventListener('click', TDA.ecranFormulaire.supprimerTache);
    // Le rappel : on met à jour l'aperçu à chaque changement (y compris l'échéance)
    ['champ-type-rappel', 'champ-rappel-nombre', 'champ-rappel-unite', 'champ-rappel', 'champ-echeance']
      .forEach(id => $(id).addEventListener('input', TDA.ecranFormulaire.majChampsRappel));
    $('champ-type-rappel').addEventListener('change', TDA.ecranFormulaire.majChampsRappel);
    $('raccourcis-echeance').addEventListener('click', e => {
      const b = e.target.closest('[data-horizon]');
      if (b) { $('champ-echeance').value = dateHorizon(b.dataset.horizon); TDA.ecranFormulaire.majChampsRappel(); }
    });
    $('champ-duree').addEventListener('change', e => { $('aide-decouper').hidden = Number(e.target.value) < 60; });
    $('champ-repetition').addEventListener('change', TDA.ecranFormulaire.majChampsRepetition);
    $('champ-intervalle').addEventListener('input', TDA.ecranFormulaire.majChampsRepetition);
    $('choix-jours-repetition').addEventListener('click', e => {
      const b = e.target.closest('[data-jour-repetition]');
      if (!b) return;
      b.classList.toggle('actif');
      b.setAttribute('aria-pressed', b.classList.contains('actif'));
    });
    $('liste-recurrentes').addEventListener('click', TDA.ecranListe.surClicListe);
    $('bouton-supprimer-serie').addEventListener('click', TDA.ecranFormulaire.supprimerSerie);

    // L'assistant « Rappel récurrent »
    $('bouton-ajouter-recurrent').addEventListener('click', TDA.ecranAssistant.ouvrirAssistant);
    $('etape-modeles').addEventListener('click', e => {
      const carte = e.target.closest('[data-modele]');
      if (carte) TDA.ecranAssistant.choisirModele(carte.dataset.modele);
    });
    $('champs-modele').addEventListener('click', e => {
      const jour = e.target.closest('[data-jour]');
      if (!jour) return;
      jour.classList.toggle('actif');
      jour.setAttribute('aria-pressed', jour.classList.contains('actif'));
    });
    $('champs-modele').addEventListener('change', TDA.ecranAssistant.majQuestions);
    $('bouton-retour-modeles').addEventListener('click', TDA.ecranAssistant.ouvrirAssistant);
    $('bouton-annuler-recurrent').addEventListener('click', () => $('dialogue-recurrent').close());
    $('formulaire-recurrent').addEventListener('submit', TDA.ecranAssistant.creerRecurrent);

    $('voir-tout').addEventListener('change', e => { etat.voirTout = e.target.checked; TDA.ecranListe.afficher(); });

    $('bouton-reglages').addEventListener('click', TDA.ecranReglages.ouvrirReglages);
    $('editeur-moments').addEventListener('click', TDA.ecranReglages.surClicReglages);
    $('editeur-moments').addEventListener('input', TDA.ecranReglages.surSaisieReglages);
    $('bouton-nouveau-moment').addEventListener('click', TDA.ecranReglages.nouveauMoment);
    $('bouton-enregistrer-reglages').addEventListener('click', TDA.ecranReglages.enregistrerReglages);
    $('bouton-fermer-reglages').addEventListener('click', () => $('dialogue-reglages').close());
    $('bouton-tester-rappel').addEventListener('click', TDA.ecranReglages.testerRappel);
    $('bouton-reactiver-rappels').addEventListener('click', TDA.ecranReglages.reactiverRappels);
    $('bouton-alarmes-exactes').addEventListener('click', async () => {
      await TDA.natif.ouvrirReglageAlarmesExactes();   // ouvre le réglage Android
    });
    $('bouton-annuler-report').addEventListener('click', () => $('dialogue-report').close());
    $('choix-verrou').addEventListener('change', TDA.ecranReglages.changerVerrou);
    $('bouton-changer-code').addEventListener('click', TDA.ecranReglages.changerCodeVerrou);
    $('choix-biometrie').addEventListener('change', TDA.ecranReglages.changerBiometrie);
    $('bouton-exporter').addEventListener('click', TDA.ecranSauvegarde.exporter);

    // Les onglets, l'agenda et le suivi du cycle
    $('onglet-taches').addEventListener('click', () => TDA.ecranAgenda.changerOnglet('taches'));
    $('onglet-agenda').addEventListener('click', () => TDA.ecranAgenda.changerOnglet('agenda'));
    $('vue-agenda').addEventListener('click', TDA.ecranAgenda.surClicAgenda);
    $('question-cycle').addEventListener('click', TDA.ecranAgenda.surClicQuestionCycle);
    $('bouton-activer-cycle').addEventListener('click', TDA.ecranAgenda.ouvrirActivationCycle);
    $('bouton-annuler-cycle').addEventListener('click', () => $('dialogue-cycle').close());
    $('formulaire-cycle').addEventListener('submit', TDA.ecranAgenda.activerCycle);
    $('bouton-desactiver-cycle').addEventListener('click', TDA.ecranAgenda.desactiverCycle);
    $('bouton-ajouter-periode').addEventListener('click', TDA.ecranAgenda.ajouterPeriodeCycle);
    $('liste-dates-cycle').addEventListener('click', TDA.ecranAgenda.supprimerPeriodeCycle);
    $('bouton-fermer-dates-cycle').addEventListener('click', () => $('dialogue-dates-cycle').close());
    $('choix-widget-titres').addEventListener('change', e => {
      etat.reglages.widgetTitres = e.target.checked;   // appliqué tout de suite
      TDA.stockage.ecrireReglages(etat.reglages);
      TDA.ecranListe.afficher();
    });
    $('champ-importer').addEventListener('change', TDA.ecranSauvegarde.importer);

    // Quand on revient sur l'appli (onglet ou téléphone rallumé) : on rafraîchit.
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) return;
      tic();
      TDA.ecranReglages.verifierRappels(); // retour dans l'appli : on revérifie les rappels
    });
  }

  // Exécuté régulièrement : rappels + changement de moment de vie.
  function tic() {
    const rattrape = TDA.ecranListe.rattraperRecurrentes();
    const sonne = TDA.rappels.verifier(etat.taches, new Date(), texte => afficherBandeau(texte));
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
    setInterval(tic, TDA.config.INTERVALLE_RAPPELS_MS);

    // Protection des données : on demande au système de ne pas les effacer
    // de lui-même, et on propose une sauvegarde si la dernière est ancienne.
    TDA.stockage.demanderPersistance();
    setTimeout(TDA.ecranSauvegarde.proposerSauvegarde, 3000); // après 3 s, pour ne pas tout montrer d'un coup
  }

  // On lance tout quand la page est prête.
  document.addEventListener('DOMContentLoaded', demarrer);

  return {};
})();
