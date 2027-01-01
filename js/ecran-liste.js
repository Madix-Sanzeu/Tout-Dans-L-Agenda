/* =====================================================================
   ecran-liste.js — L'ONGLET « TÂCHES » : LA LISTE ET SES BOUTONS
   ---------------------------------------------------------------------
   - afficher() : redessine tout l'écran à partir des données (carte
     « Maintenant », liste triée, reportées, récurrentes à venir, faites) ;
   - les actions sur une tâche : C'est fait, Annuler, Pas maintenant,
     Reprendre, Je commence / Pause, cocher une étape ;
   - la notification « tâche du moment » (appli Android) : son programme
     (programme.js), et ses boutons appuyés appli fermée ;
   - les tâches récurrentes : passer à la date suivante, rattraper les oublis.
   Le tri est calculé dans priorite.js ; ici, seulement l'écran et les clics.
   ===================================================================== */

window.TDA = window.TDA || {};

TDA.ecranListe = (function () {

  // Le socle commun (état, raccourcis, petits outils d'affichage) : voir ecran-commun.js
  const { $, MINUTE_MS, afficherBandeau, dateLisible, dureeLisible, estAujourdhui, etat, nouvelId, proteger, sauverEtAfficher, trouverTache } = TDA.ecran;


  /* ------------------------------------------------------------------
     3. L'AFFICHAGE
     ------------------------------------------------------------------ */

  // Les petites pastilles colorées (étiquettes, moment, échéance...)
  function htmlMeta(tache, montrerMoment) {
    let html = '';
    // La case de la matrice d'Eisenhower (calculée par priorite.js)
    if (tache.quadrant && !tache.faiteLe) {
      const Q = TDA.config.QUADRANTS[tache.quadrant];
      html += `<span class="pastille pastille-case" style="--c:${Q.couleur}">${Q.emoji} ${Q.nom}</span>`;
    }
    // "Nouveau" est calculé automatiquement (voir priorite.js), pas coché.
    if (TDA.priorite.estNouvelle(tache)) {
      const n = TDA.config.NOUVEAU;
      html += `<span class="pastille" style="--c:${n.couleur}">${n.emoji} ${n.nom}</span>`;
    }
    // Urgent / Important sont déjà résumés par la case ; on n'affiche que "Agréable".
    for (const e of TDA.config.ETIQUETTES) {
      if (tache.etiquettes.includes(e.id) && (e.id === 'agreable' || tache.faiteLe)) {
        html += `<span class="pastille" style="--c:${e.couleur}">${e.emoji} ${e.nom}</span>`;
      }
    }
    if (montrerMoment) {
      const m = TDA.moments.trouver(etat.moments, tache.moment);
      html += `<span class="pastille" style="--c:${m.couleur}">${m.emoji} ${proteger(m.nom)}</span>`;
    }
    if (tache.recurrence) html += `<span class="pastille pastille-recurrence">🔁 ${TDA.recurrence.libelle(tache.recurrence)}</span>`;
    if (tache.echeance) html += `<span>📅 ${dateLisible(tache.echeance)}</span>`;
    // Durée affichée AVEC la marge d'un tiers conseillée par l'article
    if (tache.duree) html += `<span title="Estimation ${tache.duree} min + un tiers de marge">⏱ ≈ ${dureeLisible(TDA.priorite.dureeAvecMarge(tache))}</span>`;
    const etapes = tache.etapes || [];
    if (etapes.length) html += `<span>🪜 ${etapes.filter(e => e.fait).length}/${etapes.length} étapes</span>`;
    if (tache.rappel && !tache.rappelEnvoye) html += `<span>🔔 ${dateLisible(tache.rappel)}</span>`;
    if (tache.reporteJusqua && TDA.priorite.estReportee(tache)) html += `<span>⏭ jusqu'à ${dateLisible(tache.reporteJusqua)}</span>`;
    return html;
  }

  // Une ligne de la liste. "data-action" et "data-id" servent à savoir
  // sur quoi on a cliqué (voir la fonction "surClicListe").
  function htmlLigne(tache, options = {}) {
    const m = TDA.moments.trouver(etat.moments, tache.moment);
    const fait = Boolean(tache.faiteLe);
    return `
      <li class="tache ${fait ? 'faite' : ''}" style="--couleur-moment:${m.couleur}">
        <button class="case" data-action="${fait ? 'defaire' : 'faire'}" data-id="${tache.id}"
                aria-label="${fait ? 'Remettre à faire' : 'Marquer comme faite'}">${fait ? '✓' : ''}</button>
        <div class="tache-corps">
          <div class="tache-titre">${proteger(tache.titre)}</div>
          <div class="meta">
            ${htmlMeta(tache, options.montrerMoment)}
            ${fait || options.enAttente ? '' : `<button class="score" data-action="raisons" data-id="${tache.id}" title="Pourquoi ce rang ?">Pourquoi ? ${tache.score} pts</button>`}
          </div>
          <div class="raisons" id="raisons-${tache.id}" hidden>${(tache.raisons || []).join(' · ') || 'Aucun critère'}</div>
        </div>
        ${options.enPause ? `<button class="bouton-texte" data-action="garder" data-id="${tache.id}">Garder</button>` : ''}
        ${options.reportee ? `<button class="bouton-texte" data-action="reprendre" data-id="${tache.id}">Reprendre</button>` : ''}        ${fait ? '' : `<button class="bouton-texte" data-action="modifier" data-id="${tache.id}" aria-label="Modifier">✎</button>`}
      </li>`;
  }

  // Redessine tout l'écran à partir de "etat".
  // Le moment en cours, sous le titre
  // (un moment coupé par des vacances n'est pas annoncé)
  function afficherMomentActuel(actifs, maintenant) {
    const coupes = TDA.vacances.momentsCoupes(etat.vacances, maintenant);
    const nomsActifs = actifs.filter(id => id !== 'partout' && !coupes.includes(id))
      .map(id => { const m = TDA.moments.trouver(etat.moments, id); return m.emoji + ' ' + m.nom; });
    $('moment-actuel').textContent = nomsActifs.length
      ? 'Moment : ' + nomsActifs.join(' + ')
      : coupes.length ? '🏖️ En vacances' : '🌙 Hors plages — temps libre';
  }

  // Quelles tâches afficher, et où ?
  // Les tâches récurrentes dont le rappel est encore loin attendent à part
  // (zone « Récurrentes à venir »), pour ne pas encombrer la liste.
  // Les tâches à faire avec quelqu'un sont dans leur onglet 🤝 (ecran-adaptation.js).
  // Pendant des vacances, les tâches en pause (vacances.js) ne sont pas montrées.
  function repartirTaches(actifs, maintenant) {
    const actives = etat.taches.filter(t => !TDA.vacances.estEnPause(t, etat.vacances, maintenant));
    const avance = TDA.config.RECURRENCE.AFFICHER_AVANT_MINUTES * MINUTE_MS;
    const enAttente = t => Boolean(t.recurrence) && new Date(t.rappel) - maintenant > avance;
    const aFaire = actives.filter(t => !t.faiteLe && !t.aide && !enAttente(t));
    const recurrentes = actives.filter(t => !t.faiteLe && enAttente(t))
      .sort((a, b) => a.rappel.localeCompare(b.rappel));
    const visibles = etat.voirTout ? aFaire : aFaire.filter(t => actifs.includes(t.moment));
    const triees = TDA.priorite.trier(visibles, maintenant);
    // La tâche en cours (« ▶️ Je commence ») passe tout en haut.
    const pretes = TDA.priorite.enCoursEnTete(triees.filter(t => !TDA.priorite.estReportee(t, maintenant)), actives, maintenant);
    const reportees = triees.filter(t => TDA.priorite.estReportee(t, maintenant));
    return { aFaire, recurrentes, visibles, pretes, reportees };
  }

  // La grande carte "Maintenant" = la tâche n°1
  function htmlCarteMaintenant(premiere) {
    const m = TDA.moments.trouver(etat.moments, premiere.moment);
    const Q = TDA.config.QUADRANTS[premiere.quadrant];
    const etapes = premiere.etapes || [];
    // Les étapes : on peut les cocher une à une directement sur la carte
    const htmlEtapes = etapes.length ? `
          <ol class="etapes">
            ${etapes.map((e, i) => `
              <li class="${e.fait ? 'faite' : ''}">
                <button class="case case-petite" data-action="etape" data-id="${premiere.id}" data-etape="${i}"
                        aria-label="${e.fait ? 'Décocher' : 'Cocher'} l'étape">${e.fait ? '✓' : ''}</button>
                <span>${proteger(e.texte)}</span>
              </li>`).join('')}
          </ol>` : '';
    const enCours = TDA.priorite.estEnCours(premiere);
    return `
        <article class="carte-maintenant${enCours ? ' en-cours' : ''}" style="--couleur-moment:${m.couleur}">
          ${enCours ? '<p class="badge-en-cours">▶️ En cours</p>' : ''}
          <div class="meta">${htmlMeta(premiere, true)}</div>
          <h3>${proteger(premiere.titre)}</h3>
          <p class="conseil" style="--c:${Q.couleur}">${Q.emoji} ${Q.conseil}</p>
          ${premiere.plan ? `<p class="plan-tache">💡 ${proteger(premiere.plan)}</p>` : ''}
          ${htmlEtapes}
          <div class="raisons">Pourquoi maintenant : ${premiere.raisons.join(' · ') || 'c\'est la seule tâche'}</div>
          <div class="boutons-maintenant">
            ${enCours
              ? `<button class="bouton-secondaire" data-action="pause" data-id="${premiere.id}">⏸ Pause</button>`
              : `<button class="bouton-commencer" data-action="commencer" data-id="${premiere.id}">▶️ Je commence</button>`}
            <button class="bouton-fait" data-action="faire" data-id="${premiere.id}">✅ C'est fait</button>
            <button class="bouton-secondaire" data-action="reporter" data-id="${premiere.id}">⏭ Pas maintenant</button>
            <button class="bouton-texte" data-action="modifier" data-id="${premiere.id}">✎ Modifier</button>
          </div>
        </article>`;
  }

  // Pas de tâche n°1 : un petit mot à la place de la carte
  function htmlCarteVide(aFaire) {
    if (!aFaire.length && TDA.ecranVacances.tachesEnPause().length) {
      return '<div class="carte-vide"><strong>Rien d\'essentiel pour l\'instant 🏖️</strong>Profite de tes vacances.</div>';
    }
    return `
        <div class="carte-vide">
          <strong>${aFaire.length ? 'Rien pour ce moment-ci 🎉' : 'Aucune tâche pour l\'instant'}</strong>
          ${aFaire.length ? 'Profites-en, ou coche « Tous les moments ».' : 'Ajoute la première avec le bouton ci-dessous.'}
          ${etat.taches.length ? '' : '<p><button class="bouton-secondaire" data-action="exemple">👀 Voir un exemple</button></p>'}
        </div>`;
  }

  // Le widget d'écran d'accueil (appli Android) : le NOMBRE de tâches du
  // moment en cours, les premières DANS L'ORDRE DE PRIORITÉ (carte
  // « 🎯 À faire ») + l'agenda des 3 prochains jours. Les titres
  // sauf si la personne les a masqués dans ⚙️. Jamais rien du cycle.
  function majWidget(aFaire, actifs, maintenant) {
    const pourMaintenant = TDA.priorite.trier(aFaire.filter(t => actifs.includes(t.moment)), maintenant)
      .filter(t => !TDA.priorite.estReportee(t, maintenant));
    const titresWidget = etat.reglages.widgetTitres !== false;   // visibles par défaut
    TDA.natif.majWidget(pourMaintenant.length,
      TDA.agenda.pourWidget(etat.taches, titresWidget, maintenant, etat.vacances),
      TDA.agenda.prioritesPourWidget(pourMaintenant, titresWidget));
  }

  // La notification « tâche du moment » (appli Android) : la tâche en
  // cours, sinon la première tâche du moment de vie. On envoie à Android
  // tout le PROGRAMME des prochaines heures (programme.js), pour qu'elle
  // et le widget restent à jour appli fermée. Option ⚙️ (activée par
  // défaut) ; titres visibles sauf si la personne a masqué le nom des
  // tâches (même case que pour le widget : widgetTitres) ; délai de retour
  // après un balayage choisi dans ⚙️ (retourBalayage). Les RAPPELS passent
  // par cette même notification (une seule à la fois) ; la tâche du moment
  // revient après le délai retourRappel (réglable dans 🛠 Développement).
  function majTacheDuMoment(maintenant) {
    const R = etat.reglages;
    const E = TDA.config.EN_COURS;
    const choix = (liste, id, parDefaut) => liste.find(c => c.id === id) || liste.find(c => c.id === parDefaut);
    TDA.natif.majTacheDuMoment({
      actif: R.enCoursActif !== false,
      retourSecondes: choix(E.RETOUR_APRES_BALAYAGE, R.retourBalayage, E.RETOUR_PAR_DEFAUT).secondes,
      retourRappelSecondes: choix(E.RETOUR_APRES_RAPPEL, R.retourRappel, E.RETOUR_RAPPEL_PAR_DEFAUT).secondes,
      afficherTitres: R.widgetTitres !== false,
      programme: TDA.programme.calculer(etat.taches, etat.moments, R.widgetTitres !== false, maintenant, etat.vacances)
    });
  }

  // Une zone repliable (reportées, récurrentes à venir, faites aujourd'hui) :
  // sa liste, son nombre, et cachée si elle est vide.
  function afficherZone(nom, taches, options) {
    $('liste-' + nom).innerHTML = taches.map(t => htmlLigne(t, options)).join('');
    $('nb-' + nom).textContent = taches.length;
    $('zone-' + nom).hidden = taches.length === 0;
  }

  // REDESSINE TOUT l'onglet Tâches à partir des données.
  function afficher() {
    const maintenant = new Date();
    const actifs = TDA.moments.actifs(etat.moments, maintenant);
    afficherMomentActuel(actifs, maintenant);
    TDA.ecranVacances.afficherZone();
    const { aFaire, recurrentes, visibles, pretes, reportees } = repartirTaches(actifs, maintenant);

    $('maintenant').innerHTML = pretes[0] ? htmlCarteMaintenant(pretes[0]) : htmlCarteVide(aFaire);
    majWidget(aFaire, actifs, maintenant);
    if (TDA.natif.estNatif()) majTacheDuMoment(maintenant);   // calcul inutile dans un navigateur

    // Suivi du cycle (option) : la question du jour, et l'onglet Agenda
    TDA.ecranAgenda.afficherQuestionCycle();
    TDA.ecranAgenda.afficherAgenda();
    TDA.ecranAdaptation.afficherOngletAide();

    // La suite de la liste
    $('liste').innerHTML = pretes.slice(1).map(t => htmlLigne(t, { montrerMoment: etat.voirTout })).join('');

    // Les tâches cachées parce qu'elles appartiennent à un autre moment
    const cachees = aFaire.length - visibles.length;
    $('info-autres-moments').textContent = cachees > 0
      ? `${cachees} tâche${cachees > 1 ? 's attendent' : ' attend'} un autre moment de vie.`
      : '';

    afficherZone('reportees', reportees, { reportee: true, montrerMoment: true });
    afficherZone('recurrentes', recurrentes, { enAttente: true, montrerMoment: true });
    afficherZone('pause', TDA.ecranVacances.tachesEnPause(maintenant), { enAttente: true, enPause: true, montrerMoment: true });
    afficherZone('faites', etat.taches.filter(t => estAujourdhui(t.faiteLe)));
  }


  /* ------------------------------------------------------------------
     4. LES ACTIONS SUR LES TÂCHES
     ------------------------------------------------------------------ */

  function faire(id) {
    const { message, annuler } = marquerFaite(trouverTache(id));
    sauverEtAfficher();
    afficherBandeau(message, 'Annuler', annuler);
  }

  // Coche la tâche (sans enregistrer : l'appelant s'en charge).
  // "quand" : l'heure où elle a été faite (maintenant, ou l'heure de
  // l'appui sur la notification appli fermée).
  // Renvoie le message du bandeau et de quoi annuler.
  function marquerFaite(t, quand = new Date()) {
    t.commenceeLe = null;                                   // plus « en cours »
    if (t.recurrence) return faireRecurrente(t, quand);
    t.faiteLe = quand.toISOString();
    return { message: 'Bravo, une de moins ! 🎉', annuler: () => defaire(t.id) };
  }

  // Une tâche récurrente faite :
  // 1. on range une COPIE dans « Faites aujourd'hui » (l'historique) ;
  // 2. la tâche elle-même passe à sa prochaine date.
  // La copie garde l'état d'avant, pour pouvoir tout annuler.
  function faireRecurrente(t, maintenant) {
    // Faite en avance (avant son rappel) → on part du rappel prévu ; sinon de maintenant.
    const depart = new Date(Math.max(maintenant, new Date(t.rappel)));
    const prochaine = TDA.recurrence.suivante(t.recurrence, depart);

    // Plus de date après celle-ci (fin du traitement…) : la tâche est simplement terminée.
    if (!prochaine) {
      t.faiteLe = maintenant.toISOString();
      return { message: 'C\'était la dernière fois : terminé ! 🎉', annuler: () => defaire(t.id) };
    }

    const copie = structuredClone(t);
    copie.id = nouvelId();
    copie.recurrence = null;
    copie.serieId = t.id;                                   // lien vers la tâche d'origine
    copie.faiteLe = maintenant.toISOString();
    copie.commenceeLe = null;
    copie.avant = { titre: t.titre, rappel: t.rappel, echeance: t.echeance, rappelEnvoye: t.rappelEnvoye,
                    reporteJusqua: t.reporteJusqua, etapes: structuredClone(t.etapes || []) };
    etat.taches.push(copie);

    avancerRecurrente(t, prochaine, false);
    t.reporteJusqua = null;
    (t.etapes || []).forEach(e => { e.fait = false; });     // les étapes repartent à zéro

    return { message: 'Fait ! Prochaine fois : ' + dateLisible(t.rappel), annuler: () => defaire(copie.id) };
  }

  // Place la tâche récurrente à une nouvelle date de rappel.
  // L'échéance (si elle existe) garde le même écart avec le rappel.
  function avancerRecurrente(t, nouvelleDate, dejaSonne) {
    if (t.echeance) {
      const ecart = new Date(t.echeance) - new Date(t.rappel);
      t.echeance = new Date(nouvelleDate.getTime() + ecart).toISOString();
    }
    t.rappel = nouvelleDate.toISOString();
    t.rappelEnvoye = dejaSonne;
    majAge(t);
  }

  // Anniversaire avec année de naissance : le titre se termine par l'âge,
  // ex. « Souhaiter l'anniversaire de Léa (37 ans) ». À chaque nouvelle
  // année, on remplace l'ancien âge par le nouveau.
  // L'âge se calcule à la date de l'anniversaire : l'échéance pour la tâche
  // « cadeau » (prévenue quelques jours avant), sinon le rappel.
  function majAge(t) {
    if (!t.anneeNaissance) return;
    const jourJ = new Date(t.echeance || t.rappel);
    const age = jourJ.getFullYear() - t.anneeNaissance;
    t.titre = t.titre.replace(/ \(\d+ ans?\)$/, '') + ' ' + TDA.modeles.texteAge(age);
  }

  function defaire(id) {
    const t = trouverTache(id);
    // Copie d'une tâche récurrente : on remet la tâche d'origine comme avant.
    if (t.serieId) {
      const origine = trouverTache(t.serieId);
      if (origine && t.avant) Object.assign(origine, t.avant);
      etat.taches = etat.taches.filter(x => x.id !== t.id);
      return sauverEtAfficher();
    }
    t.faiteLe = null;
    sauverEtAfficher();
  }

  // Une tâche récurrente oubliée (appli fermée, pas cochée) : si sa date
  // SUIVANTE est déjà passée, on la fait avancer jusqu'à la plus récente.
  // Ex. : médicament de 8 h non coché hier → la tâche affiche celui d'aujourd'hui.
  // Dans l'appli Android, le téléphone a déjà sonné (rappel programmé) : on
  // note le rappel "déjà sonné". Sinon (essai dans un navigateur), l'appli
  // affiche le bandeau une fois.
  // Renvoie true si quelque chose a changé.
  function rattraperRecurrentes(maintenant = new Date()) {
    let change = false;
    const dejaSonne = TDA.natif.estNatif();
    for (const t of etat.taches) {
      if (!t.recurrence || t.faiteLe || !t.rappel) continue;
      let prochaine = TDA.recurrence.suivante(t.recurrence, new Date(t.rappel));
      for (let securite = 0; prochaine && prochaine <= maintenant && securite < TDA.config.RECURRENCE.ESSAIS_MAX; securite++) {
        avancerRecurrente(t, prochaine, dejaSonne);
        prochaine = TDA.recurrence.suivante(t.recurrence, prochaine);
        change = true;
      }
      // Date tombée pendant des vacances : une tâche fréquente passe à la suivante.
      if (prochaine && new Date(t.rappel) <= maintenant && TDA.vacances.sauterDate(t, prochaine, etat.vacances)) {
        avancerRecurrente(t, prochaine, false);
        change = true;
      }
    }
    return change;
  }

  // « Pas maintenant » : une petite fenêtre propose de combien repousser
  // la tâche (15 min, 30 min, 1 h, 3 h, 6 h, 24 h : la liste est dans config.js).
  function reporter(id) {
    $('choix-report').innerHTML = TDA.config.REPORTS_MINUTES.map(minutes =>
      `<button type="button" class="bouton-secondaire" data-minutes="${minutes}">Dans ${dureeLisible(minutes)}</button>`).join('');
    $('choix-report').onclick = e => {
      const bouton = e.target.closest('[data-minutes]');
      if (!bouton) return;
      $('dialogue-report').close();
      reporterDe(id, Number(bouton.dataset.minutes));
    };
    $('dialogue-report').showModal();
  }

  function reporterDe(id, minutes) {
    const t = trouverTache(id);
    t.reporteJusqua = new Date(Date.now() + minutes * MINUTE_MS).toISOString();
    t.commenceeLe = null;                                   // reportée = plus « en cours »
    // Reporter ne fait pas oublier : le rappel est reprogrammé à la fin du report.
    t.rappel = t.reporteJusqua;
    t.rappelEnvoye = false;
    TDA.adaptation.compterReport(t);                       // pour « On l'adapte ? »
    sauverEtAfficher();
    afficherBandeau(`Reportée de ${dureeLisible(minutes)}.`, 'Annuler', () => reprendre(id));
    // Reportée souvent ? On propose de l'adapter (ecran-adaptation.js).
    TDA.ecranAdaptation.proposerSiBesoin(id);
  }

  function reprendre(id) {
    trouverTache(id).reporteJusqua = null;
    sauverEtAfficher();
  }

  // « ▶️ Je commence » : la tâche passe EN COURS. Une seule à la fois :
  // commencer une tâche met les autres en pause.
  function commencer(id) {
    marquerCommencee(trouverTache(id));
    sauverEtAfficher();
    afficherBandeau('C\'est parti ! 💪', 'Annuler', () => pause(id));
  }

  // (sans enregistrer : l'appelant s'en charge)
  function marquerCommencee(t, quand = new Date()) {
    etat.taches.forEach(x => { x.commenceeLe = null; });
    t.commenceeLe = quand.toISOString();
    t.reporteJusqua = null;                                 // commencée = plus reportée
  }

  // « ⏸ Pause » : la tâche n'est plus en cours (elle reste à faire).
  function pause(id) {
    trouverTache(id).commenceeLe = null;
    sauverEtAfficher();
  }

  // Un bouton appuyé sur une NOTIFICATION (voir natif.js, ecouterActions).
  // La tâche a pu être supprimée ou faite entre-temps : on vérifie.
  function surActionNotification(action, id) {
    if (action === 'ouvrir-aide') return TDA.ecranAgenda.changerOnglet('aide');   // rappel de l'onglet 🤝
    const t = trouverTache(id);
    if (!t || t.faiteLe) return;
    if (action === 'commencer') commencer(id);
    if (action === 'faire') faire(id);
  }

  // Les boutons appuyés sur la notification « tâche du moment » APPLI
  // FERMÉE (Java les a notés, voir natif.js) : on les applique aux tâches,
  // dans l'ordre et à l'heure où ils ont été appuyés. Appelé au démarrage
  // et à chaque retour dans l'appli (app.js).
  async function appliquerActionsNotification() {
    const actions = await TDA.natif.lireActionsNotification();
    let faites = 0;
    for (const a of actions) {
      const t = trouverTache(a.id);
      if (!t || t.faiteLe) continue;                      // supprimée ou déjà faite entre-temps
      if (a.action === 'commencer') marquerCommencee(t, new Date(a.quand));
      if (a.action === 'faire') { marquerFaite(t, new Date(a.quand)); faites++; }
    }
    if (!actions.length) return;
    sauverEtAfficher();   // renvoie aussi le programme à jour à Android (qui oublie alors ces appuis)
    if (faites) afficherBandeau(faites > 1 ? `${faites} tâches cochées depuis la notification 🎉` : 'Tâche cochée depuis la notification 🎉');
  }

  // Un seul "écouteur" pour tous les boutons des listes : on lit
  // data-action / data-id sur l'élément cliqué. (C'est la "délégation".)
  function surClicListe(evenement) {
    const bouton = evenement.target.closest('[data-action]');
    if (!bouton) return;
    const id = bouton.dataset.id;
    switch (bouton.dataset.action) {
      case 'faire':     faire(id); break;
      case 'defaire':   defaire(id); break;
      case 'reporter':  reporter(id); break;
      case 'reprendre': reprendre(id); break;
      case 'garder':    TDA.ecranVacances.garder([trouverTache(id)]); break;
      case 'commencer': commencer(id); break;
      case 'pause':     pause(id); break;
      case 'modifier':  TDA.ecranFormulaire.ouvrirFormulaire(id); break;
      case 'raisons':   $('raisons-' + id).hidden = !$('raisons-' + id).hidden; break;
      case 'etape':     cocherEtape(id, Number(bouton.dataset.etape)); break;
      case 'exemple':   TDA.exemples.chargerExemple(); break;
    }
  }

  // Cocher une étape. Quand toutes sont cochées, on propose de finir la tâche.
  function cocherEtape(id, index) {
    const t = trouverTache(id);
    t.etapes[index].fait = !t.etapes[index].fait;
    sauverEtAfficher();
    if (t.etapes.every(e => e.fait)) {
      afficherBandeau('Toutes les étapes sont faites !', 'Terminer la tâche', () => faire(id));
    }
  }

  // Branche les boutons de cet écran (appelé une fois au démarrage par app.js).
  function brancher() {
    ['maintenant', 'liste', 'liste-reportees', 'liste-faites', 'liste-recurrentes', 'liste-pause']
      .forEach(id => $(id).addEventListener('click', surClicListe));
    $('voir-tout').addEventListener('change', e => { etat.voirTout = e.target.checked; afficher(); });
    $('bouton-annuler-report').addEventListener('click', () => $('dialogue-report').close());
    TDA.natif.ecouterActions(surActionNotification);       // boutons des notifications (Android)
  }

  return { afficher, brancher, faire, rattraperRecurrentes, appliquerActionsNotification };
})();
