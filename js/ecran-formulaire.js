/* =====================================================================
   ecran-formulaire.js — LE FORMULAIRE « AJOUTER / MODIFIER UNE TÂCHE »
   ---------------------------------------------------------------------
   Ouvrir le formulaire (vide ou rempli), lire les champs, enregistrer,
   supprimer ; le rappel facultatif (X heures / X jours avant l'échéance,
   ou date précise) et la répétition (tâche récurrente).
   ===================================================================== */

window.TDA = window.TDA || {};

TDA.ecranFormulaire = (function () {

  // Le socle commun (état, raccourcis, petits outils d'affichage) : voir ecran-commun.js
  const { $, HEURE_MS, JOUR_MS, NOMS_JOURS, ORDRE_JOURS, afficherBandeau, borner, dateHorizon, dateLisible, demanderConfirmation, depuisChampDate, etat, nouvelId, pluriel, proteger, sauverEtAfficher, trouverTache, versChampDate } = TDA.ecran;


  /* ------------------------------------------------------------------
     5. LE FORMULAIRE "AJOUTER / MODIFIER"
     ------------------------------------------------------------------ */

  // Les étiquettes à cocher ("Nouveau" n'y figure pas : il est automatique)
  // et le menu des moments (par défaut : le moment en cours, sinon "N'importe quand").
  function remplirEtiquettesEtMoment(t) {
    $('choix-etiquettes').innerHTML = TDA.config.ETIQUETTES.map(e => {
      const coche = t ? t.etiquettes.includes(e.id) : false;
      return `<label style="--c:${e.couleur}"><input type="checkbox" value="${e.id}" ${coche ? 'checked' : ''}>${e.emoji} ${e.nom}</label>`;
    }).join('');
    // En vacances, on ne propose pas d'office un moment coupé (la tâche serait aussitôt en pause).
    const coupes = TDA.vacances.momentsCoupes(etat.vacances, new Date());
    const actifs = TDA.moments.actifs(etat.moments).filter(id => !coupes.includes(id));
    const momentParDefaut = actifs[1] || 'partout';
    $('champ-moment').innerHTML = TDA.moments.tous(etat.moments)
      .map(m => `<option value="${m.id}">${m.emoji} ${proteger(m.nom)}</option>`).join('');
    $('champ-moment').value = t ? t.moment : momentParDefaut;
  }

  // Rappel FACULTATIF (décision du 29/11) : « Pas de rappel » pour une
  // nouvelle tâche ; sinon X heures / X jours avant l'échéance, ou une date.
  // (Une tâche récurrente garde toujours son rappel : ses dates en dépendent.)
  function remplirRappel(t) {
    const rappelActif = t && t.rappel && (!t.rappelEnvoye || t.recurrence);
    const type = !rappelActif ? '' : (t.rappelAvant && t.echeance ? 'avant' : 'date');
    $('champ-type-rappel').value = type;
    $('champ-rappel-nombre').value = t && t.rappelAvant ? t.rappelAvant.nombre : 1;
    $('champ-rappel-unite').value = t && t.rappelAvant ? t.rappelAvant.unite : 'heure';
    $('champ-rappel').value = rappelActif ? versChampDate(t.rappel) : '';
    majChampsRappel();
  }

  // Une tâche d'une série (prises d'un médicament, anniversaire + cadeau) :
  // on propose aussi de supprimer toute la série d'un coup.
  function afficherBoutonSerie(t) {
    const serie = t && t.groupe ? etat.taches.filter(x => x.groupe === t.groupe && !x.faiteLe) : [];
    $('bouton-supprimer-serie').hidden = serie.length < 2;
    $('bouton-supprimer-serie').textContent = `Supprimer toute la série (${serie.length})`;
  }

  // Ouvre le formulaire : vide (nouvelle tâche) ou rempli (id d'une tâche).
  function ouvrirFormulaire(id = null) {
    etat.tacheEnEdition = id;
    const t = id ? trouverTache(id) : null;

    $('titre-dialogue-tache').textContent = t ? 'Modifier la tâche' : 'Nouvelle tâche';
    $('bouton-supprimer').hidden = !t;
    $('bouton-supprimer').dataset.confirmer = '';
    $('bouton-supprimer').textContent = 'Supprimer';
    $('champ-titre').value = t ? t.titre : '';

    remplirEtiquettesEtMoment(t);
    TDA.ecranVacances.remplirCaseGarder(t);

    $('champ-echeance').value = t ? versChampDate(t.echeance) : '';
    $('champ-duree').value = t && t.duree ? String(t.duree) : '';
    $('aide-decouper').hidden = !(t && t.duree >= TDA.config.DECOUPER_DES_MINUTES);
    // Les étapes : une par ligne dans la zone de texte
    $('champ-etapes').value = t && t.etapes ? t.etapes.map(e => e.texte).join('\n') : '';
    // Les repères d'échéance (« Aujourd'hui », « Cette semaine »...)
    $('raccourcis-echeance').innerHTML = TDA.config.HORIZONS
      .map(h => `<button type="button" data-horizon="${h.id}">${h.nom}</button>`).join('');
    remplirRappel(t);
    afficherRepetition(t ? t.recurrence : null);
    // "Répéter" ne sert qu'à personnaliser une tâche existante :
    // pour en créer une, il y a l'assistant « 🔁 Rappel récurrent ».
    $('bloc-repetition').hidden = !t;
    afficherBoutonSerie(t);

    $('dialogue-tache').showModal();
    $('champ-titre').focus();
  }

  // La répétition : elle part de la date du rappel (l'"ancre").
  // Si on modifie une tâche sans toucher au rappel, on garde l'ancre d'origine
  // (sinon un report "Pas maintenant" décalerait toutes les dates suivantes).
  // "Toutes les semaines le lundi" avec un rappel un mardi : on cale le
  // premier rappel sur le prochain jour coché.
  function ajouterRepetition(donnees) {
    const ancienne = etat.tacheEnEdition ? trouverTache(etat.tacheEnEdition) : null;
    donnees.recurrence = lireRepetition(donnees.rappel);
    if (donnees.recurrence && ancienne && ancienne.recurrence && ancienne.rappel === donnees.rappel) {
      donnees.recurrence.ancre = ancienne.recurrence.ancre;
    }
    const r = donnees.recurrence;
    if (r && r.unite === 'semaine' && r.jours.length && !r.jours.includes(new Date(donnees.rappel).getDay())) {
      const premiere = TDA.recurrence.suivante(r, new Date(new Date(donnees.rappel).getTime() - 1));
      donnees.rappel = premiere.toISOString();
      r.ancre = donnees.rappel;
    }
  }

  // Les étapes (une par ligne) : on garde l'état "fait" des lignes qui n'ont pas changé.
  function lireEtapes() {
    const anciennes = etat.tacheEnEdition ? (trouverTache(etat.tacheEnEdition).etapes || []) : [];
    return $('champ-etapes').value.split('\n').map(l => l.trim()).filter(Boolean)
      .map(texte => ({ texte, fait: Boolean(anciennes.find(a => a.texte === texte && a.fait)) }));
  }

  // Lit et vérifie les champs du formulaire.
  // Renvoie les données de la tâche, ou null (et prévient) si quelque chose manque.
  function lireFormulaire(titre) {
    // Le rappel : facultatif, mais il doit être cohérent.
    const lecture = lireRappel();
    if (lecture.erreur) {
      afficherBandeau(lecture.erreur);
      return null;
    }
    // … et nécessaire pour une tâche qui se répète (ses dates en partent).
    if (!lecture.rappel && $('champ-repetition').value) {
      afficherBandeau('Pour répéter une tâche, choisis quand te le rappeler.');
      $('champ-type-rappel').focus();
      return null;
    }

    const donnees = {
      titre,
      etiquettes: [...$('choix-etiquettes').querySelectorAll('input:checked')].map(i => i.value),
      moment: $('champ-moment').value,
      gardeeEnVacances: $('champ-garder-vacances').checked,
      echeance: depuisChampDate($('champ-echeance').value),
      duree: $('champ-duree').value ? Number($('champ-duree').value) : null,
      rappel: lecture.rappel,
      rappelAvant: lecture.rappelAvant   // { nombre, unite } ou null (pour s'en souvenir en modifiant)
    };
    ajouterRepetition(donnees);
    donnees.etapes = lireEtapes();
    return donnees;
  }

  function enregistrerFormulaire(evenement) {
    evenement.preventDefault(); // empêche le rechargement de la page
    const titre = $('champ-titre').value.trim();
    if (!titre) return;
    const donnees = lireFormulaire(titre);
    if (!donnees) return;

    let t = trouverTache(etat.tacheEnEdition);
    if (t) {
      if (donnees.rappel !== t.rappel) t.rappelEnvoye = false; // nouveau rappel → il pourra sonner
      Object.assign(t, donnees);                                // copie les nouveaux champs
    } else {
      t = {
        id: nouvelId(),
        ...donnees,
        rappelEnvoye: false,
        creeLe: new Date().toISOString(),
        faiteLe: null,
        reporteJusqua: null
      };
      etat.taches.push(t);
    }

    $('dialogue-tache').close();
    sauverEtAfficher();
    TDA.ecranVacances.prevenirSiEnPause([t]);
  }

  function supprimerTache() {
    const t = trouverTache(etat.tacheEnEdition);
    if (!t) return;
    // Confirmation en deux clics, sans fenêtre du navigateur (plus doux,
    // et les fenêtres "confirm()" sont bloquées dans certains contextes).
    const bouton = $('bouton-supprimer');
    if (bouton.dataset.confirmer !== 'oui') {
      bouton.dataset.confirmer = 'oui';
      bouton.textContent = 'Vraiment supprimer ?';
      return;
    }
    etat.taches = etat.taches.filter(x => x.id !== t.id);
    $('dialogue-tache').close();
    sauverEtAfficher();
  }

  // --- La répétition dans le formulaire ---
  const UNITES = { jour: ['jour', 'jours'], semaine: ['semaine', 'semaines'], mois: ['mois', 'mois'], an: ['an', 'ans'] };

  // Remplit les champs "Répéter" à partir d'une règle (ou null = Jamais).
  function afficherRepetition(regle) {
    $('champ-repetition').value = regle ? regle.unite : '';
    $('champ-intervalle').value = regle ? regle.intervalle : 1;
    const jours = regle && regle.jours ? regle.jours : [];
    $('choix-jours-repetition').innerHTML = ORDRE_JOURS.map(j => `
      <button type="button" class="jour ${jours.includes(j) ? 'actif' : ''}" data-jour-repetition="${j}"
              aria-pressed="${jours.includes(j)}">${NOMS_JOURS[j]}</button>`).join('');
    // Date de fin (champ "date" = "2026-12-10", en heure locale)
    $('champ-fin-repetition').value = regle && regle.fin ? versChampDate(regle.fin).slice(0, 10) : '';
    majChampsRepetition();
  }

  // Montre / cache "tous les N ..." et les jours, selon le choix.
  function majChampsRepetition() {
    const unite = $('champ-repetition').value;
    $('zone-intervalle').hidden = !unite;
    $('choix-jours-repetition').hidden = unite !== 'semaine';
    $('zone-fin-repetition').hidden = !unite;
    if (!unite) return;
    const n = Number($('champ-intervalle').value) || 1;
    $('unite-intervalle').textContent = UNITES[unite][n > 1 ? 1 : 0];
    // Semaine sans jour coché : on coche le jour du rappel, par défaut.
    if (unite === 'semaine' && !$('choix-jours-repetition').querySelector('.actif')) {
      const rappelChoisi = lireRappel().rappel;
      const jourRappel = rappelChoisi ? new Date(rappelChoisi).getDay() : new Date().getDay();
      const bouton = $('choix-jours-repetition').querySelector(`[data-jour-repetition="${jourRappel}"]`);
      if (bouton) { bouton.classList.add('actif'); bouton.setAttribute('aria-pressed', 'true'); }
    }
  }

  // Lit les champs et fabrique la règle (ou null si "Jamais").
  function lireRepetition(rappelIso) {
    const unite = $('champ-repetition').value;
    if (!unite) return null;
    const jours = unite === 'semaine'
      ? [...$('choix-jours-repetition').querySelectorAll('.actif')].map(b => Number(b.dataset.jourRepetition))
      : [];
    const intervalle = borner(Math.floor(Number($('champ-intervalle').value) || 1), 1, TDA.config.RECURRENCE.INTERVALLE_MAX);
    const finTexte = $('champ-fin-repetition').value;   // vide = pas d'arrêt prévu
    const fin = finTexte ? TDA.recurrence.finDeJournee(new Date(finTexte + 'T12:00')).toISOString() : null;
    return { unite, intervalle, jours, ancre: rappelIso, fin };
  }

  // Supprime toutes les tâches à faire d'une même série (l'historique des
  // fois "faites" est gardé). Avec la fenêtre de confirmation de l'appli.
  async function supprimerSerie() {
    const t = trouverTache(etat.tacheEnEdition);
    if (!t || !t.groupe) return;
    const serie = etat.taches.filter(x => x.groupe === t.groupe && !x.faiteLe);
    $('dialogue-tache').close();
    const ok = await demanderConfirmation('Supprimer toute la série ?',
      serie.map(x => '• ' + x.titre).join('\n'), 'Supprimer les ' + serie.length);
    if (!ok) return;
    etat.taches = etat.taches.filter(x => !(x.groupe === t.groupe && !x.faiteLe));
    sauverEtAfficher();
    afficherBandeau(pluriel(serie.length, 'rappel') + ' supprimé' + (serie.length > 1 ? 's' : '') + '.');
  }

  // Les boutons "Dans 15 min", "Dans 1 h", "Demain 9 h", "Aucun"
  /* ---------- Le rappel du formulaire ----------
     Trois choix : pas de rappel ; X heures / X jours AVANT l'échéance ;
     une date précise (utile pour une tâche sans échéance). */

  // Lit les champs. Renvoie { rappel, rappelAvant } (rappel = date ISO ou null),
  // ou { erreur: 'message' } si quelque chose ne va pas.
  function lireRappel() {
    const type = $('champ-type-rappel').value;
    if (type === 'date') {
      const rappel = depuisChampDate($('champ-rappel').value);
      return rappel ? { rappel, rappelAvant: null } : { erreur: 'Choisis la date du rappel.' };
    }
    if (type !== 'avant') return { rappel: null, rappelAvant: null };
    const echeance = depuisChampDate($('champ-echeance').value);
    if (!echeance) return { erreur: 'Pour un rappel « avant l\'échéance », choisis d\'abord « Pour quand ? ».' };
    const nombre = Math.max(0, Math.round(Number($('champ-rappel-nombre').value) || 0));
    const unite = $('champ-rappel-unite').value;
    const ecartMs = nombre * (unite === 'jour' ? JOUR_MS : HEURE_MS);
    const date = new Date(new Date(echeance).getTime() - ecartMs);
    // Une tâche déjà existante garde son rappel s'il n'a pas changé (même passé).
    const ancienne = etat.tacheEnEdition ? trouverTache(etat.tacheEnEdition) : null;
    const inchange = ancienne && ancienne.rappel === date.toISOString();
    if (date < new Date() && !inchange) {
      return { erreur: 'Ce rappel tomberait dans le passé : choisis un délai plus court.' };
    }
    return { rappel: date.toISOString(), rappelAvant: { nombre, unite } };
  }

  // Montre les bons champs selon le choix, et l'aperçu de la date du rappel.
  function majChampsRappel() {
    const type = $('champ-type-rappel').value;
    $('zone-rappel-avant').hidden = type !== 'avant';
    $('champ-rappel').hidden = type !== 'date';
    const lecture = lireRappel();
    $('apercu-rappel').textContent = !type ? ''
      : lecture.erreur ? '⚠️ ' + lecture.erreur
      : '→ ' + dateLisible(lecture.rappel);
  }

  // Branche les boutons de cet écran (appelé une fois au démarrage par app.js).
  function brancher() {
    $('bouton-ajouter').addEventListener('click', () => ouvrirFormulaire());
    $('formulaire-tache').addEventListener('submit', enregistrerFormulaire);
    $('bouton-annuler').addEventListener('click', () => $('dialogue-tache').close());
    $('bouton-supprimer').addEventListener('click', supprimerTache);
    $('bouton-supprimer-serie').addEventListener('click', supprimerSerie);
    // Le rappel : on met à jour l'aperçu à chaque changement (y compris l'échéance)
    ['champ-type-rappel', 'champ-rappel-nombre', 'champ-rappel-unite', 'champ-rappel', 'champ-echeance']
      .forEach(id => $(id).addEventListener('input', majChampsRappel));
    $('champ-type-rappel').addEventListener('change', majChampsRappel);
    $('raccourcis-echeance').addEventListener('click', e => {
      const b = e.target.closest('[data-horizon]');
      if (b) { $('champ-echeance').value = dateHorizon(b.dataset.horizon); majChampsRappel(); }
    });
    $('champ-duree').addEventListener('change', e => { $('aide-decouper').hidden = Number(e.target.value) < TDA.config.DECOUPER_DES_MINUTES; });
    $('champ-repetition').addEventListener('change', majChampsRepetition);
    $('champ-intervalle').addEventListener('input', majChampsRepetition);
    $('choix-jours-repetition').addEventListener('click', e => {
      const b = e.target.closest('[data-jour-repetition]');
      if (!b) return;
      b.classList.toggle('actif');
      b.setAttribute('aria-pressed', b.classList.contains('actif'));
    });
  }

  return { brancher, ouvrirFormulaire };
})();
