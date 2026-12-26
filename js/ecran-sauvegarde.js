/* =====================================================================
   ecran-sauvegarde.js — LA SAUVEGARDE (ÉCRAN)
   ---------------------------------------------------------------------
   Les tâches ne sont que sur l'appareil. Pour ne pas les perdre (appli
   désinstallée, changement de téléphone) : « 💾 Sauvegarder » crée un
   fichier, « 📂 Restaurer » le relit ; rappel doux si la dernière
   sauvegarde est ancienne. Le fichier lui-même : stockage.js.
   ===================================================================== */

window.TDA = window.TDA || {};

TDA.ecranSauvegarde = (function () {

  // Le socle commun (état, raccourcis, petits outils d'affichage) : voir ecran-commun.js
  const { $, JOUR_MS, afficherBandeau, demanderConfirmation, etat, pluriel } = TDA.ecran;


  /* ---------- La sauvegarde dans un fichier ----------
     Les tâches ne sont que sur l'appareil. Pour ne pas les perdre (appli
     désinstallée, changement de téléphone), on fabrique un petit fichier texte (JSON)
     que la personne range où elle veut, puis "Restaurer" le relit. */

  // Nombre de jours entiers écoulés depuis une date ISO (null si pas de date).
  function joursDepuis(iso) {
    if (!iso) return null;
    return Math.floor((Date.now() - new Date(iso).getTime()) / JOUR_MS);
  }

  // Le petit texte "Dernière sauvegarde : …" (page Sauvegarde et tuile des réglages).
  function texteEtatSauvegarde() {
    const jours = joursDepuis(TDA.stockage.lireDerniereSauvegarde());
    let message;
    if (jours === null) message = '⚠️ Aucune sauvegarde pour l\'instant.';
    else if (jours === 0) message = '✅ Dernière sauvegarde : aujourd\'hui.';
    else if (jours === 1) message = '✅ Dernière sauvegarde : hier.';
    else message = (jours > TDA.config.SAUVEGARDE_RAPPEL_JOURS ? '⚠️' : '✅')
      + ' Dernière sauvegarde : il y a ' + jours + ' jours.';
    return message;
  }

  function afficherEtatSauvegarde() {
    $('etat-sauvegarde').textContent = texteEtatSauvegarde();
  }

  // Bouton "Sauvegarder" : on ouvre le menu "Partager" d'Android, la
  // personne envoie le fichier vers Drive, ses e-mails, WhatsApp…
  async function sauvegarderDansFichier() {
    const texte = JSON.stringify(TDA.stockage.exporter(), null, 2);
    const nom = 'tda-sauvegarde-' + new Date().toISOString().slice(0, 10);

    // Appli Android : on passe par le menu "Partager" d'Android (voir natif.js).
    if (TDA.natif.estNatif()) {
      try {
        await TDA.natif.partagerFichier(nom + '.json', texte);
        sauvegardeReussie();
      } catch (e) {
        if (!/cancel|annul/i.test(e.message || '')) afficherBandeau('Sauvegarde impossible : ' + e.message);
      }
      return;
    }

    // Essai dans un navigateur (ordinateur) : simple téléchargement.
    telecharger(texte, nom + '.json');
  }

  // Téléchargement classique d'un fichier fabriqué dans la page.
  function telecharger(texte, nomFichier) {
    const lien = document.createElement('a');
    lien.href = URL.createObjectURL(new Blob([texte], { type: 'application/json' }));
    lien.download = nomFichier;
    lien.click();
    setTimeout(() => URL.revokeObjectURL(lien.href), 1000);
    sauvegardeReussie();
  }

  function sauvegardeReussie() {
    TDA.stockage.noterSauvegarde();
    afficherEtatSauvegarde();
    afficherBandeau('Sauvegarde faite. 💾 Garde bien ce fichier.');
  }

  // Bouton "Restaurer" : on relit un fichier de sauvegarde.
  function restaurerDepuisFichier(evenement) {
    const fichier = evenement.target.files[0];
    evenement.target.value = ''; // pour pouvoir choisir 2 fois le même fichier
    if (!fichier) return;
    fichier.text().then(texte => {
      let donnees;
      try { donnees = JSON.parse(texte); } catch (e) { donnees = null; }
      if (!donnees || !Array.isArray(donnees.taches)) {
        afficherBandeau('Ce fichier n\'est pas une sauvegarde TDA valide.');
        return;
      }
      // La restauration REMPLACE la liste actuelle : on prévient toujours avant.
      const avant = etat.taches.length, apres = donnees.taches.length;
      const date = donnees.exporteLe ? new Date(donnees.exporteLe).toLocaleDateString('fr-FR') : '?';
      demanderConfirmation('Restaurer la sauvegarde ?',
        'Sauvegarde du ' + date + ' : ' + pluriel(apres, 'tâche') + '. '
        + (avant === 0 ? 'Ta liste actuelle est vide.'
          : avant === 1 ? 'Elle remplacera ta tâche actuelle.'
          : 'Elle remplacera tes ' + avant + ' tâches actuelles.'),
        'Restaurer'
      ).then(ok => { if (ok) restaurer(donnees); });
    });
  }

  // Remplace les données par celles de la sauvegarde, puis redessine.
  function restaurer(donnees) {
    TDA.stockage.importer(donnees);
    etat.taches = TDA.stockage.lireTaches();
    etat.moments = TDA.stockage.lireMoments();
    etat.vacances = TDA.stockage.lireVacances();
    TDA.natif.planifier(etat.taches); // reprogramme les rappels sur le téléphone
    $('dialogue-reglages').close();
    TDA.ecranListe.afficher();
    afficherBandeau(pluriel(donnees.taches.length, 'tâche') + ' restaurée' + (donnees.taches.length > 1 ? 's.' : '.'));
  }

  // Au démarrage : si on a des tâches et pas de sauvegarde récente,
  // on le propose gentiment (au plus une fois par jour, sans bloquer).
  function proposerSauvegarde() {
    if (!etat.taches.length) return;
    const jours = joursDepuis(TDA.stockage.lireDerniereSauvegarde());
    if (jours !== null && jours < TDA.config.SAUVEGARDE_RAPPEL_JOURS) return;
    if (joursDepuis(TDA.stockage.lireDernierRappelSauvegarde()) === 0) return;
    TDA.stockage.noterRappelSauvegarde();
    // Ton choisi avec Learnhavior : tutoiement, doux, sans culpabiliser.
    afficherBandeau('Pense à sauvegarder tes tâches si tu as 2 min devant toi 💾', 'Sauvegarder', sauvegarderDansFichier);
  }

  // Branche les boutons de cet écran (appelé une fois au démarrage par app.js).
  function brancher() {
    $('bouton-exporter').addEventListener('click', sauvegarderDansFichier);
    $('champ-importer').addEventListener('change', restaurerDepuisFichier);
  }

  return { afficherEtatSauvegarde, brancher, proposerSauvegarde, texteEtatSauvegarde };
})();
