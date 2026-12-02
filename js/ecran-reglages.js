/* =====================================================================
   ecran-reglages.js — L'ÉCRAN DES RÉGLAGES (⚙️)
   ---------------------------------------------------------------------
   Les moments de vie (éditeur), l'état des rappels (garde-fou, notification
   de test), le verrouillage (le fonctionnement est dans verrou.js).
   ===================================================================== */

window.TDA = window.TDA || {};

TDA.ecranReglages = (function () {

  // Le socle commun (état, raccourcis, petits outils d'affichage) : voir ecran-commun.js
  const { $, NOMS_JOURS, ORDRE_JOURS, afficherBandeau, copiePlage, dateLisible, etat, nouvelId, proteger, sauverEtAfficher } = TDA.ecran;

  let momentsBrouillon = []; // copie modifiable pendant l'édition des réglages

  function ouvrirReglages() {
    momentsBrouillon = structuredClone(etat.moments);
    afficherEditeurMoments();
    afficherEtatRappels();
    TDA.ecranSauvegarde.afficherEtatSauvegarde();
    afficherReglageVerrou();
    TDA.ecranAgenda.afficherReglageCycle();
    $('dialogue-reglages').showModal();
  }

  function afficherEditeurMoments() {
    $('editeur-moments').innerHTML = momentsBrouillon.map((m, i) => `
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

  // Clics dans l'éditeur de moments (délégation, comme pour la liste)
  function surClicReglages(evenement) {
    const bouton = evenement.target.closest('[data-reglage]');
    if (!bouton) return;
    const bloc = bouton.closest('.moment-edition');
    const moment = momentsBrouillon[Number(bloc.dataset.index)];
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
      case 'supprimer-moment': momentsBrouillon.splice(Number(bloc.dataset.index), 1); break;
    }
    afficherEditeurMoments();
  }

  // Saisie dans les champs texte / heure de l'éditeur
  function surSaisieReglages(evenement) {
    const champ = evenement.target.dataset.champ;
    if (!champ) return;
    const bloc = evenement.target.closest('.moment-edition');
    const moment = momentsBrouillon[Number(bloc.dataset.index)];
    const plageEl = evenement.target.closest('.plage');
    if (plageEl) moment.plages[Number(plageEl.dataset.plage)][champ] = evenement.target.value;
    else moment[champ] = evenement.target.value;
  }

  function nouveauMoment() {
    const N = TDA.config.NOUVEAU_MOMENT;
    momentsBrouillon.push({
      id: 'm-' + nouvelId(), nom: 'Nouveau moment', emoji: '📌',
      couleur: N.couleurs[momentsBrouillon.length % N.couleurs.length],
      plages: [copiePlage(N.plage)]
    });
    afficherEditeurMoments();
  }

  function enregistrerReglages() {
    // Les tâches d'un moment supprimé passent en "N'importe quand".
    const idsRestants = momentsBrouillon.map(m => m.id);
    for (const t of etat.taches) {
      if (t.moment !== 'partout' && !idsRestants.includes(t.moment)) t.moment = 'partout';
    }
    etat.moments = momentsBrouillon;
    TDA.stockage.ecrireMoments(etat.moments);
    $('dialogue-reglages').close();
    sauverEtAfficher();
    afficherBandeau('Réglages enregistrés.');
  }

  // Le bloc "Rappels" des réglages : état de la dernière vérification,
  // bouton de test, et (Android 12 et plus) les rappels à la minute près.
  function afficherEtatRappels() {
    const natif = TDA.natif.estNatif();
    $('etat-rappels').textContent = natif
      ? '📱 Les rappels sont programmés directement sur le téléphone, sans Internet ni serveur. Ils sonnent même appli fermée.'
      : 'ℹ️ Essai dans un navigateur : les rappels ne sonnent que dans l\'appli Android.';
    $('zone-rappels-natifs').hidden = !natif;
    $('zone-alarmes-exactes').hidden = true;
    if (!natif) return;
    TDA.natif.alarmesExactes().then(ok => { $('zone-alarmes-exactes').hidden = ok; });
    // La dernière vérification : OK (✅) ou le problème rencontré (⚠️)
    const v = TDA.stockage.lireVerifRappels();
    $('etat-verif-rappels').textContent = v
      ? `${v.ok ? '✅' : '⚠️'} Dernière vérification : ${dateLisible(v.quand)}${v.message ? ' — ' + v.message : ''}`
      : 'Pas encore vérifié.';
    afficherRappelsEnAttente();
  }

  // Ce qu'ANDROID garde réellement en attente (et pas ce que l'appli croit
  // avoir demandé) : nombre de rappels, le prochain, et si l'heure exacte
  // est autorisée. Utile pour comprendre un rappel qui n'arrive pas.
  async function afficherRappelsEnAttente() {
    const zone = $('etat-attente-rappels');
    zone.textContent = '';
    try {
      const [attente, exactes] = await Promise.all([TDA.natif.rappelsEnAttente(), TDA.natif.alarmesExactes()]);
      const prochain = attente.prochain
        ? ` — prochain : ${dateLisible(attente.prochain.quand)} (« ${attente.prochain.titre} »)`
        : '';
      zone.textContent = `📋 Rappels en attente sur le téléphone : ${attente.nombre}${prochain}. `
        + `⏰ À la minute près : ${exactes ? 'oui' : 'non'}.`;
    } catch (e) {
      zone.textContent = '📋 Rappels en attente : impossible de le savoir (' + (e && e.message) + ').';
    }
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

  // "Envoyer une notification de test" : Android l'affiche dans 10 secondes.
  async function testerRappel() {
    const bouton = $('bouton-tester-rappel');
    bouton.disabled = true;
    try {
      await TDA.natif.tester();
      afficherBandeau('Notification de test programmée : elle arrive dans 10 secondes. Tu peux fermer l\'appli.');
    } catch (e) {
      afficherBandeau('Test impossible : ' + e.message);
    }
    bouton.disabled = false;
    afficherEtatRappels();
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
    $('editeur-moments').addEventListener('click', surClicReglages);
    $('editeur-moments').addEventListener('input', surSaisieReglages);
    $('bouton-nouveau-moment').addEventListener('click', nouveauMoment);
    $('bouton-enregistrer-reglages').addEventListener('click', enregistrerReglages);
    $('bouton-fermer-reglages').addEventListener('click', () => $('dialogue-reglages').close());
    $('bouton-tester-rappel').addEventListener('click', testerRappel);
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
    });
  }

  return { brancher, changerBiometrie, verifierRappels };
})();
