/* =====================================================================
   ecran-reglages.js — L'ÉCRAN DES RÉGLAGES (⚙️)
   ---------------------------------------------------------------------
   Un accueil à tuiles (avec un résumé de chaque sujet), puis une page par
   sujet : rappels et notifications, moments de vie, code (le fonctionnement
   est dans verrou.js), sauvegarde, cycle. Tout s'applique tout de suite.
   Aussi : le garde-fou des rappels (bandeau « Tes rappels sont coupés »).
   ===================================================================== */

window.TDA = window.TDA || {};

TDA.ecranReglages = (function () {

  // Le socle commun (état, raccourcis, petits outils d'affichage) : voir ecran-commun.js
  const { $, NOMS_JOURS, ORDRE_JOURS, afficherBandeau, copiePlage, demanderConfirmation, etat, nouvelId, pluriel, proteger, sauverEtAfficher } = TDA.ecran;

  /* ---------- La navigation : accueil à tuiles → une page par sujet ----------
     Chaque page (<section class="page-reglages" data-page="…"> dans
     index.html) a sa fonction d'affichage, appelée à son ouverture.
     D'autres fichiers peuvent ajouter leur page (ajouterPage), comme la
     page « Développement » (ecran-developpement.js), retirable d'un bloc. */
  const PAGES = {
    notifications: () => { afficherEtatRappels(); afficherReglageNotifications(); TDA.ecranAdaptation.afficherReglageAide(); },
    moments: () => afficherEditeurMoments(),
    confidentialite: () => afficherReglageVerrou(),
    sauvegarde: () => TDA.ecranSauvegarde.afficherEtatSauvegarde(),
    cycle: () => TDA.ecranAgenda.afficherReglageCycle()
  };

  function ajouterPage(nom, afficher) {
    PAGES[nom] = afficher;
  }

  function ouvrirReglages() {
    retourAccueil();
    $('dialogue-reglages').showModal();
  }

  // Ouvre directement une page (ex. « Gérer » de la carte des vacances).
  function ouvrirSurPage(nom) {
    ouvrirReglages();
    ouvrirPage(nom);
  }

  function pageOuverte() {
    const section = document.querySelector('.page-reglages:not([hidden])');
    return section ? section.dataset.page : null;
  }

  function ouvrirPage(nom) {
    const section = document.querySelector(`.page-reglages[data-page="${nom}"]`);
    if (!section) return;
    $('reglages-accueil').hidden = true;
    section.hidden = false;
    $('titre-reglages').textContent = section.dataset.titre;
    $('bouton-retour-reglages').hidden = false;
    if (PAGES[nom]) PAGES[nom]();
    $('dialogue-reglages').scrollTop = 0;
  }

  function retourAccueil() {
    document.querySelectorAll('.page-reglages').forEach(section => { section.hidden = true; });
    $('reglages-accueil').hidden = false;
    $('titre-reglages').textContent = 'Réglages';
    $('bouton-retour-reglages').hidden = true;
    afficherResumes();
    $('dialogue-reglages').scrollTop = 0;
  }

  // Touche « retour » du téléphone (ou Échap) : depuis une page, on revient
  // à l'accueil des réglages au lieu de tout fermer.
  function surRetourTelephone(evenement) {
    if (!pageOuverte()) return;
    evenement.preventDefault();
    retourAccueil();
  }

  /* ---------- Les résumés des tuiles : l'essentiel d'un coup d'œil ---------- */
  function afficherResumes() {
    const R = etat.reglages;
    const natif = TDA.natif.estNatif();
    $('resume-notifications').textContent = natif
      ? `Tâche du moment : ${R.enCoursActif !== false ? 'affichée' : 'coupée'} · noms ${R.widgetTitres !== false ? 'visibles' : 'masqués'}`
      : 'Les rappels sonnent dans l\'appli Android';
    $('resume-notifications').textContent += TDA.ecranAdaptation.resumeRappelAide();
    if (natif) {
      TDA.natif.alarmesExactes().then(ok => {
        if (!ok) $('resume-notifications').textContent = '⚠️ Rappels pas à la minute près : à autoriser';
      });
    }
    $('resume-moments').textContent = etat.moments.length
      ? etat.moments.map(m => `${m.emoji} ${m.nom}`).join(' · ')
      : 'Aucun : tout est « N\'importe quand »';
    $('resume-confidentialite').textContent = TDA.verrou.estActif()
      ? '🔒 Code activé' + (TDA.verrou.biometrieActive() ? ' · empreinte' : '')
      : 'Pas de code à l\'ouverture';
    $('resume-sauvegarde').textContent = TDA.ecranSauvegarde.texteEtatSauvegarde();
    $('resume-vacances').textContent = TDA.ecranVacances.resume();
    $('resume-cycle').textContent = etat.cycle ? 'Activé' : 'Désactivé (facultatif)';
  }

  /* ---------- Page « Moments de vie » ----------
     On modifie directement etat.moments ; chaque changement est enregistré
     tout de suite (enregistrerMoments). */
  function afficherEditeurMoments() {
    $('editeur-moments').innerHTML = etat.moments.map((m, i) => `
      <div class="moment-edition" data-index="${i}">
        <div class="moment-entete">
          <input value="${proteger(m.emoji)}" data-champ="emoji" aria-label="Emoji" maxlength="4">
          <input value="${proteger(m.nom)}" data-champ="nom" aria-label="Nom du moment" maxlength="30">
          <button type="button" class="bouton-texte" data-reglage="supprimer-moment" aria-label="Supprimer ce moment">🗑</button>
        </div>
        ${m.plages.map((p, j) => `
          <div class="plage" data-plage="${j}">
            ${ORDRE_JOURS.map(jour => `<button type="button" class="jour ${p.jours.includes(jour) ? 'actif' : ''}"
                data-reglage="jour" data-jour="${jour}">${NOMS_JOURS[jour]}</button>`).join('')}
            <input type="time" value="${p.debut}" data-champ="debut" aria-label="Début">
            →
            <input type="time" value="${p.fin}" data-champ="fin" aria-label="Fin">
            <button type="button" class="bouton-texte" data-reglage="supprimer-plage" aria-label="Supprimer cette plage">✕</button>
          </div>`).join('')}
        <button type="button" class="bouton-texte" data-reglage="ajouter-plage">＋ plage horaire</button>
      </div>`).join('');
  }

  // Enregistre les moments et redessine la liste. Les tâches d'un moment
  // supprimé passent en « N'importe quand ».
  function enregistrerMoments() {
    const idsRestants = etat.moments.map(m => m.id);
    for (const t of etat.taches) {
      if (t.moment !== 'partout' && !idsRestants.includes(t.moment)) t.moment = 'partout';
    }
    TDA.stockage.ecrireMoments(etat.moments);
    sauverEtAfficher();
  }

  // Clics dans l'éditeur de moments (délégation, comme pour la liste)
  async function surClicReglages(evenement) {
    const bouton = evenement.target.closest('[data-reglage]');
    if (!bouton) return;
    const bloc = bouton.closest('.moment-edition');
    const index = Number(bloc.dataset.index);
    const moment = etat.moments[index];
    const plageEl = bouton.closest('.plage');
    const plage = plageEl ? moment.plages[Number(plageEl.dataset.plage)] : null;

    switch (bouton.dataset.reglage) {
      case 'jour': {
        const jour = Number(bouton.dataset.jour);
        plage.jours = plage.jours.includes(jour) ? plage.jours.filter(j => j !== jour) : [...plage.jours, jour];
        break;
      }
      case 'supprimer-plage': moment.plages.splice(Number(plageEl.dataset.plage), 1); break;
      case 'ajouter-plage': moment.plages.push(copiePlage(TDA.config.NOUVELLE_PLAGE)); break;
      case 'supprimer-moment':
        if (!(await confirmerSuppressionMoment(moment))) return;
        etat.moments.splice(index, 1);
        break;
    }
    enregistrerMoments();
    afficherEditeurMoments();
  }

  // Plus de bouton « Annuler » : on confirme avant de supprimer un moment.
  function confirmerSuppressionMoment(moment) {
    const nombre = etat.taches.filter(t => !t.faiteLe && t.moment === moment.id).length;
    const suite = nombre === 1 ? ' Sa tâche à faire passera en « N\'importe quand ».'
      : nombre ? ` Ses ${pluriel(nombre, 'tâche')} à faire passeront en « N'importe quand ».` : '';
    return demanderConfirmation('Supprimer ce moment ?', `« ${moment.emoji} ${moment.nom} » sera supprimé.${suite}`, 'Supprimer');
  }

  // Champs texte / heure de l'éditeur : enregistrés quand on quitte le champ
  // (évènement « change »), pour ne pas tout recalculer à chaque lettre.
  function surSaisieReglages(evenement) {
    const champ = evenement.target.dataset.champ;
    if (!champ) return;
    const bloc = evenement.target.closest('.moment-edition');
    const moment = etat.moments[Number(bloc.dataset.index)];
    const plageEl = evenement.target.closest('.plage');
    if (plageEl) moment.plages[Number(plageEl.dataset.plage)][champ] = evenement.target.value;
    else moment[champ] = evenement.target.value;
    enregistrerMoments();
  }

  function nouveauMoment() {
    const N = TDA.config.NOUVEAU_MOMENT;
    etat.moments.push({
      id: 'm-' + nouvelId(), nom: 'Nouveau moment', emoji: '📌',
      couleur: N.couleurs[etat.moments.length % N.couleurs.length],
      plages: [copiePlage(N.plage)]
    });
    enregistrerMoments();
    afficherEditeurMoments();
  }

  /* ---------- Page « Rappels et notifications » ---------- */

  // Notification « tâche du moment » et widget (appli Android seulement).
  // Activés PAR DÉFAUT (seul « false », case décochée, les coupe).
  function afficherReglageNotifications() {
    $('zone-reglage-widget').hidden = !TDA.natif.estNatif();
    $('choix-widget-titres').checked = etat.reglages.widgetTitres !== false;
    $('choix-en-cours-actif').checked = etat.reglages.enCoursActif !== false;
    // Délai de retour après un balayage (liste dans config.js, 10 s par défaut)
    const E = TDA.config.EN_COURS;
    $('choix-retour-balayage').innerHTML = E.RETOUR_APRES_BALAYAGE
      .map(c => `<option value="${c.id}">${c.nom}${c.id === E.RETOUR_PAR_DEFAUT ? ' (conseillé)' : ''}</option>`).join('');
    $('choix-retour-balayage').value = etat.reglages.retourBalayage || E.RETOUR_PAR_DEFAUT;
    $('choix-retour-balayage').disabled = etat.reglages.enCoursActif === false;
  }

  // L'état des rappels : un message clair, et (Android 12 et plus) le
  // bouton pour autoriser les rappels à la minute près. Le diagnostic
  // détaillé (test, rappels en attente) est dans la page « Développement ».
  function afficherEtatRappels() {
    const natif = TDA.natif.estNatif();
    $('etat-rappels').textContent = natif
      ? '✅ Les rappels sont programmés directement sur le téléphone, sans Internet ni serveur. Ils sonnent même appli fermée.'
      : 'ℹ️ Essai dans un navigateur : les rappels ne sonnent que dans l\'appli Android.';
    $('zone-alarmes-exactes').hidden = true;
    if (!natif) return;
    TDA.natif.alarmesExactes().then(ok => { $('zone-alarmes-exactes').hidden = ok; });
  }

  // GARDE-FOU : vérifie que les rappels appli fermée fonctionnent toujours.
  // Si le téléphone a retiré la permission de notifications, on affiche
  // un bandeau rouge en haut de l'écran principal, avec un bouton pour
  // tout réactiver d'un toucher. Fonctionne sur tous les téléphones :
  // on ne regarde que ce qu'Android dit réellement.
  async function verifierRappels() {
    const resultat = await TDA.natif.verifier(etat.taches);
    $('alerte-rappels').hidden = resultat !== 'coupe';
  }

  async function reactiverRappels() {
    const bouton = $('bouton-reactiver-rappels');
    bouton.disabled = true;
    try {
      const resultat = await TDA.natif.reactiver(etat.taches);
      if (resultat === 'reglages') {
        // Les réglages du téléphone sont ouverts : au retour dans l'appli,
        // verifierRappels() cachera le bandeau si tout est bon.
        afficherBandeau('Active « Autoriser les notifications » pour TDA, puis reviens dans l\'appli.');
      } else {
        $('alerte-rappels').hidden = true;
        afficherBandeau('Rappels réactivés 🔔 Ils arriveront même appli fermée.');
      }
    } catch (e) {
      afficherBandeau(e.message);
    }
    bouton.disabled = false;
  }

  /* ---------- Le verrouillage par code (et empreinte) ----------
     Tout le fonctionnement est dans js/verrou.js ; ici, seulement les
     réglages. Ils agissent tout de suite (pas besoin d'« Enregistrer »). */
  async function afficherReglageVerrou() {
    const actif = TDA.verrou.estActif();
    $('choix-verrou').checked = actif;
    $('zone-verrou-actif').hidden = !actif;
    // Empreinte : seulement dans l'appli Android. Si le téléphone
    // ne le permet pas, la case est grisée et on dit pourquoi.
    $('zone-biometrie').hidden = !(actif && TDA.natif.estNatif());
    if (!actif || !TDA.natif.estNatif()) return;
    const bio = await TDA.verrou.etatBiometrie();
    $('choix-biometrie').checked = bio.possible && TDA.verrou.biometrieActive();
    $('choix-biometrie').disabled = !bio.possible;
    $('info-biometrie').textContent = bio.possible
      ? 'Attention : toute empreinte enregistrée dans le téléphone pourra alors ouvrir l\'appli.'
      : '⚠️ ' + bio.raison;
  }

  async function changerVerrou(e) {
    if (e.target.checked) {
      if (await TDA.verrou.activer()) afficherBandeau('🔒 Verrouillage activé.');
    } else if (await TDA.verrou.desactiver()) {
      afficherBandeau('Verrouillage enlevé.');
    }
    afficherReglageVerrou();
  }

  async function changerCodeVerrou() {
    if (await TDA.verrou.changerCode()) afficherBandeau('Nouveau code enregistré.');
  }

  async function changerBiometrie(e) {
    try {
      const ok = await TDA.verrou.changerBiometrie(e.target.checked);
      if (!ok && e.target.checked) afficherBandeau('Empreinte non activée.');
    } catch (erreur) {
      afficherBandeau(erreur.message);
    }
    afficherReglageVerrou();
  }

  // Branche les boutons de cet écran (appelé une fois au démarrage par app.js).
  function brancher() {
    $('bouton-reglages').addEventListener('click', ouvrirReglages);
    $('reglages-accueil').addEventListener('click', e => {
      const tuile = e.target.closest('[data-page]');
      if (tuile) ouvrirPage(tuile.dataset.page);
    });
    $('bouton-retour-reglages').addEventListener('click', retourAccueil);
    $('dialogue-reglages').addEventListener('cancel', surRetourTelephone);
    $('bouton-fermer-reglages').addEventListener('click', () => $('dialogue-reglages').close());
    $('editeur-moments').addEventListener('click', surClicReglages);
    $('editeur-moments').addEventListener('change', surSaisieReglages);
    $('bouton-nouveau-moment').addEventListener('click', nouveauMoment);
    $('bouton-reactiver-rappels').addEventListener('click', reactiverRappels);
    $('bouton-alarmes-exactes').addEventListener('click', async () => {
      await TDA.natif.ouvrirReglageAlarmesExactes();   // ouvre le réglage Android
    });
    $('choix-verrou').addEventListener('change', changerVerrou);
    $('bouton-changer-code').addEventListener('click', changerCodeVerrou);
    $('choix-biometrie').addEventListener('change', changerBiometrie);
    brancherInterrupteur('choix-widget-titres', 'widgetTitres');
    brancherInterrupteur('choix-en-cours-actif', 'enCoursActif');
    // Délai de retour de la notification « tâche du moment » après un balayage
    $('choix-retour-balayage').addEventListener('change', e => {
      etat.reglages.retourBalayage = e.target.value;
      TDA.stockage.ecrireReglages(etat.reglages);
      TDA.ecranListe.afficher();
    });
  }

  // Un interrupteur de ⚙️ → un petit réglage (etat.reglages), appliqué tout de suite.
  function brancherInterrupteur(idCase, nomReglage) {
    $(idCase).addEventListener('change', e => {
      etat.reglages[nomReglage] = e.target.checked;
      TDA.stockage.ecrireReglages(etat.reglages);
      TDA.ecranListe.afficher();
      afficherReglageNotifications();
    });
  }

  return { ajouterPage, brancher, changerBiometrie, ouvrirSurPage, verifierRappels };
})();
