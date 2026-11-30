/* =====================================================================
   app.js — LE CHEF D'ORCHESTRE
   ---------------------------------------------------------------------
   Ce fichier relie tout :
   1. il charge les données (stockage.js) ;
   2. il les trie (priorite.js) selon le moment en cours (moments.js) ;
   3. il les AFFICHE (fonction "afficher") ;
   4. il réagit aux clics (fonction "brancherEvenements") ;
   5. il vérifie les rappels régulièrement (rappels.js).

   Règle d'or de ce fichier : à chaque modification des données, on
   appelle "sauverEtAfficher()". L'écran est entièrement redessiné à
   partir des données : il ne peut donc jamais être "désynchronisé".
   ===================================================================== */

window.TDA = window.TDA || {};

TDA.app = (function () {

  /* ------------------------------------------------------------------
     1. L'ÉTAT : toutes les données en mémoire pendant que l'appli tourne
     ------------------------------------------------------------------ */
  const etat = {
    taches: [],          // la liste de toutes les tâches
    moments: [],         // les moments de vie (Travail, Perso...)
    voirTout: false,     // case "Tous les moments" cochée ?
    tacheEnEdition: null, // id de la tâche ouverte dans le formulaire (null = nouvelle)
    onglet: 'taches',     // l'onglet affiché : 'taches' ou 'agenda'
    agenda: { mode: 'mois', jourChoisi: null }, // la vue de l'onglet Agenda (voir agenda.js)
    cycle: null,          // le suivi du cycle (null = option désactivée, voir cycle.js)
    reglages: {}          // petits réglages, ex. { widgetTitres: false }
  };
  let momentsBrouillon = []; // copie modifiable pendant l'édition des réglages

  // Raccourci : $('liste') au lieu de document.getElementById('liste')
  const $ = (id) => document.getElementById(id);

  /* ------------------------------------------------------------------
     2. PETITS OUTILS
     ------------------------------------------------------------------ */

  // Fabrique un identifiant unique, ex. "lq3k9x-a8f2c"
  function nouvelId() {
    return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  // Protège le texte saisi avant de l'insérer dans la page
  // (sinon un titre contenant "<script>" pourrait être interprété).
  function proteger(texte) {
    return String(texte).replace(/[&<>"']/g, c =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // Date ISO (stockée) → valeur pour un champ <input type="datetime-local">
  function versChampDate(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); // passe en heure locale
    return d.toISOString().slice(0, 16);                    // "2026-11-23T20:15"
  }
  // ... et l'inverse
  function depuisChampDate(valeur) {
    return valeur ? new Date(valeur).toISOString() : null;
  }

  // Affiche une date de façon lisible : "aujourd'hui 14:00", "demain 9:00", "lun. 2 déc. 10:00"
  function dateLisible(iso) {
    const d = new Date(iso);
    const heure = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    const aujourdhui = new Date(); aujourdhui.setHours(0, 0, 0, 0);
    const jour = new Date(d); jour.setHours(0, 0, 0, 0);
    const ecart = Math.round((jour - aujourdhui) / 86400000);
    if (ecart === 0) return "aujourd'hui " + heure;
    if (ecart === 1) return 'demain ' + heure;
    if (ecart === -1) return 'hier ' + heure;
    return d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }) + ' ' + heure;
  }

  // 20 → "20 min", 80 → "1 h 20", 160 → "2 h 40"
  function dureeLisible(minutes) {
    if (minutes < 60) return minutes + ' min';
    const h = Math.floor(minutes / 60), m = minutes % 60;
    return h + ' h' + (m ? ' ' + String(m).padStart(2, '0') : '');
  }

  // Les repères d'échéance en un clic : "Aujourd'hui", "Cette semaine"...
  function dateHorizon(id) {
    const d = new Date();
    const versDimanche = (7 - d.getDay()) % 7;             // jours jusqu'à dimanche
    switch (id) {
      case 'aujourdhui': break;
      case 'semaine': d.setDate(d.getDate() + versDimanche); break;
      case 'semaineProchaine': d.setDate(d.getDate() + versDimanche + 7); break;
      case 'mois': d.setMonth(d.getMonth() + 1, 0); break;  // jour 0 du mois suivant = dernier jour
      default: return '';                                    // "Plus tard" = pas d'échéance
    }
    d.setHours(20, 0, 0, 0);
    return versChampDate(d.toISOString());
  }

  function estAujourdhui(iso) {
    return iso && new Date(iso).toDateString() === new Date().toDateString();
  }

  // Message temporaire en bas de l'écran, avec un bouton facultatif ("Annuler").
  let minuteurBandeau;
  function afficherBandeau(message, actionTexte, action) {
    const bandeau = $('bandeau');
    bandeau.innerHTML = '<span>' + proteger(message) + '</span>';
    if (actionTexte) {
      const bouton = document.createElement('button');
      bouton.textContent = actionTexte;
      bouton.onclick = () => { action(); bandeau.hidden = true; };
      bandeau.appendChild(bouton);
    }
    bandeau.hidden = false;
    clearTimeout(minuteurBandeau);
    minuteurBandeau = setTimeout(() => { bandeau.hidden = true; }, 5000);
  }

  function sauverEtAfficher() {
    TDA.stockage.ecrireTaches(etat.taches);
    TDA.push.planifierSynchro(etat.taches); // tient le serveur de rappels à jour (si activé)
    afficher();
  }

  function trouverTache(id) {
    return etat.taches.find(t => t.id === id);
  }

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
        ${options.reportee ? `<button class="bouton-texte" data-action="reprendre" data-id="${tache.id}">Reprendre</button>` : ''}        ${fait ? '' : `<button class="bouton-texte" data-action="modifier" data-id="${tache.id}" aria-label="Modifier">✎</button>`}
      </li>`;
  }

  // Redessine tout l'écran à partir de "etat".
  function afficher() {
    const maintenant = new Date();
    const actifs = TDA.moments.actifs(etat.moments, maintenant);

    // a) Le moment en cours, sous le titre
    const nomsActifs = actifs.filter(id => id !== 'partout')
      .map(id => { const m = TDA.moments.trouver(etat.moments, id); return m.emoji + ' ' + m.nom; });
    $('moment-actuel').textContent = nomsActifs.length
      ? 'Moment : ' + nomsActifs.join(' + ')
      : '🌙 Hors plages — temps libre';

    // b) Quelles tâches afficher ?
    //    Les tâches récurrentes dont le rappel est encore loin attendent à part
    //    (zone « Récurrentes à venir »), pour ne pas encombrer la liste.
    const avance = TDA.config.RECURRENCE.AFFICHER_AVANT_MINUTES * 60000;
    const enAttente = t => Boolean(t.recurrence) && new Date(t.rappel) - maintenant > avance;
    const aFaire = etat.taches.filter(t => !t.faiteLe && !enAttente(t));
    const recurrentes = etat.taches.filter(t => !t.faiteLe && enAttente(t))
      .sort((a, b) => a.rappel.localeCompare(b.rappel));
    const visibles = etat.voirTout ? aFaire : aFaire.filter(t => actifs.includes(t.moment));
    const triees = TDA.priorite.trier(visibles, maintenant);
    const pretes = triees.filter(t => !TDA.priorite.estReportee(t, maintenant));
    const reportees = triees.filter(t => TDA.priorite.estReportee(t, maintenant));

    // c) La grande carte "Maintenant" = la n°1
    const premiere = pretes[0];
    if (premiere) {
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
      $('maintenant').innerHTML = `
        <article class="carte-maintenant" style="--couleur-moment:${m.couleur}">
          <div class="meta">${htmlMeta(premiere, true)}</div>
          <h3>${proteger(premiere.titre)}</h3>
          <p class="conseil" style="--c:${Q.couleur}">${Q.emoji} ${Q.conseil}</p>
          ${htmlEtapes}
          <div class="raisons">Pourquoi maintenant : ${premiere.raisons.join(' · ') || 'c\'est la seule tâche'}</div>
          <div class="boutons-maintenant">
            <button class="bouton-fait" data-action="faire" data-id="${premiere.id}">✅ C'est fait</button>
            <button class="bouton-secondaire" data-action="reporter" data-id="${premiere.id}">⏭ Pas maintenant</button>
            <button class="bouton-texte" data-action="modifier" data-id="${premiere.id}">✎ Modifier</button>
          </div>
        </article>`;
    } else {
      $('maintenant').innerHTML = `
        <div class="carte-vide">
          <strong>${aFaire.length ? 'Rien pour ce moment-ci 🎉' : 'Aucune tâche pour l\'instant'}</strong>
          ${aFaire.length ? 'Profites-en, ou coche « Tous les moments ».' : 'Ajoute la première avec le bouton ci-dessous.'}
          ${etat.taches.length ? '' : '<p><button class="bouton-secondaire" data-action="exemple">👀 Voir un exemple</button></p>'}
        </div>`;
    }

    // c bis) Le widget d'écran d'accueil (appli Android) : le NOMBRE de tâches
    //    du moment en cours, les premières DANS L'ORDRE DE PRIORITÉ (carte
    //    « 🎯 À faire ») + l'agenda des 3 prochains jours. Les titres
    //    seulement si la personne l'a choisi dans ⚙️. Jamais rien du cycle.
    const pourMaintenant = TDA.priorite.trier(aFaire.filter(t => actifs.includes(t.moment)), maintenant)
      .filter(t => !TDA.priorite.estReportee(t, maintenant));
    const titresWidget = Boolean(etat.reglages.widgetTitres);
    TDA.natif.majWidget(pourMaintenant.length,
      TDA.agenda.pourWidget(etat.taches, titresWidget, maintenant),
      TDA.agenda.prioritesPourWidget(pourMaintenant, titresWidget));

    // c ter) Suivi du cycle (option) : la question du jour, et l'onglet Agenda
    afficherQuestionCycle();
    afficherAgenda();

    // d) La suite de la liste
    $('liste').innerHTML = pretes.slice(1).map(t => htmlLigne(t, { montrerMoment: etat.voirTout })).join('');

    // e) Les tâches cachées parce qu'elles appartiennent à un autre moment
    const cachees = aFaire.length - visibles.length;
    $('info-autres-moments').textContent = cachees > 0
      ? `${cachees} tâche${cachees > 1 ? 's attendent' : ' attend'} un autre moment de vie.`
      : '';

    // f) Les zones repliables
    $('liste-reportees').innerHTML = reportees.map(t => htmlLigne(t, { reportee: true, montrerMoment: true })).join('');
    $('nb-reportees').textContent = reportees.length;
    $('zone-reportees').hidden = reportees.length === 0;

    $('liste-recurrentes').innerHTML = recurrentes.map(t => htmlLigne(t, { enAttente: true, montrerMoment: true })).join('');
    $('nb-recurrentes').textContent = recurrentes.length;
    $('zone-recurrentes').hidden = recurrentes.length === 0;

    const faites = etat.taches.filter(t => estAujourdhui(t.faiteLe));
    $('liste-faites').innerHTML = faites.map(t => htmlLigne(t)).join('');
    $('nb-faites').textContent = faites.length;
    $('zone-faites').hidden = faites.length === 0;
  }

  /* ------------------------------------------------------------------
     3 bis. L'ONGLET AGENDA ET LE SUIVI DU CYCLE
     (les calculs sont dans agenda.js et cycle.js ; ici, l'écran et les clics)
     ------------------------------------------------------------------ */

  const aujourdhuiTexte = () => TDA.cycle.texte(new Date());

  function changerOnglet(onglet) {
    etat.onglet = onglet;
    for (const nom of ['taches', 'agenda']) {
      const actif = nom === onglet;
      $('onglet-' + nom).classList.toggle('actif', actif);
      $('onglet-' + nom).setAttribute('aria-selected', actif);
      $('vue-' + nom).hidden = !actif;
    }
    afficher();
    window.scrollTo(0, 0);
  }

  function afficherAgenda() {
    if (etat.onglet !== 'agenda') return;   // inutile de dessiner un onglet caché
    if (!etat.agenda.jourChoisi) etat.agenda.jourChoisi = aujourdhuiTexte();
    $('vue-agenda').innerHTML = TDA.agenda.html(etat.taches, etat.cycle,
      { mode: etat.agenda.mode, jourChoisi: etat.agenda.jourChoisi, aujourdhui: aujourdhuiTexte() });
  }

  // Clics dans l'onglet Agenda
  function surClicAgenda(evenement) {
    const bouton = evenement.target.closest('[data-action]');
    if (!bouton) return;
    const a = etat.agenda;
    const decaler = sens => {
      const d = TDA.cycle.versDate(a.jourChoisi || aujourdhuiTexte());
      if (a.mode === 'semaine') d.setDate(d.getDate() + 7 * sens);
      else d.setMonth(d.getMonth() + sens, 1);
      a.jourChoisi = TDA.cycle.texte(d);
    };
    switch (bouton.dataset.action) {
      case 'agenda-jour':
        a.jourChoisi = bouton.dataset.jour;
        if (a.mode === 'semaine') a.mode = 'mois';   // toucher un jour de la semaine → son détail
        break;
      case 'agenda-precedent': decaler(-1); break;
      case 'agenda-suivant': decaler(1); break;
      case 'agenda-vue': a.mode = bouton.dataset.vue; break;
      case 'agenda-aujourdhui': a.jourChoisi = aujourdhuiTexte(); break;
      case 'modifier': ouvrirFormulaire(bouton.dataset.id); return;
      case 'cycle-debut': modifierCycle(c => TDA.cycle.commencer(c), 'C\'est noté.'); return;
      case 'cycle-fin': modifierCycle(c => TDA.cycle.finir(c), 'C\'est noté.'); return;
      case 'cycle-dates': ouvrirDatesCycle(); return;
      default: return;
    }
    afficherAgenda();
  }

  // Applique un changement au cycle, l'enregistre et reprogramme les notifications.
  function modifierCycle(changement, message) {
    if (!etat.cycle) return;
    changement(etat.cycle);
    TDA.stockage.ecrireCycle(etat.cycle);
    TDA.push.planifierSynchro(etat.taches);   // appli Android : reprogramme aussi les questions du cycle
    afficher();
    if (message) afficherBandeau(message);
  }

  // La carte « Petit point du jour » en haut de la vue Tâches
  function afficherQuestionCycle() {
    const q = TDA.cycle.questionDuJour(etat.cycle);
    if (!q) { $('question-cycle').innerHTML = ''; return; }
    const P = TDA.config.CYCLE.PHASES[q.phase];
    $('question-cycle').innerHTML = `
      <article class="carte-question" style="--c:${P.couleur}" aria-labelledby="titre-question-cycle">
        <p class="aide">${TDA.config.CYCLE.NOTIF_TITRE}</p>
        <h2 id="titre-question-cycle">${q.texte}</h2>
        <p>${q.detail}</p>
        <div class="raccourcis">
          ${q.reponses.map(r => `<button type="button" class="bouton-secondaire" data-action="cycle-reponse" data-reponse="${r.id}">${r.texte}</button>`).join('')}
          <button type="button" class="bouton-texte" data-action="cycle-plus-tard">Plus tard</button>
        </div>
      </article>`;
  }

  function surClicQuestionCycle(evenement) {
    const bouton = evenement.target.closest('[data-action]');
    if (!bouton || !etat.cycle) return;
    const q = TDA.cycle.questionDuJour(etat.cycle);
    if (!q) return;
    if (bouton.dataset.action === 'cycle-plus-tard') {
      modifierCycle(c => { c.plusTard = aujourdhuiTexte(); }, 'D\'accord, on en reparle demain.');
    } else {
      modifierCycle(c => TDA.cycle.repondre(c, q, bouton.dataset.reponse), 'Merci, c\'est noté 🌿');
    }
  }

  // Réglages : activer (après consentement) ou désactiver le suivi du cycle
  function afficherReglageCycle() {
    $('zone-cycle-inactif').hidden = Boolean(etat.cycle);
    $('zone-cycle-actif').hidden = !etat.cycle;
    $('zone-reglage-widget').hidden = !TDA.natif.estNatif();
    $('choix-widget-titres').checked = Boolean(etat.reglages.widgetTitres);
  }

  function ouvrirActivationCycle() {
    $('formulaire-cycle').reset();
    $('champ-cycle-debut').max = aujourdhuiTexte();
    $('champ-cycle-duree').value = TDA.config.CYCLE.DUREE_CYCLE_PAR_DEFAUT;
    $('champ-cycle-regles').value = TDA.config.CYCLE.DUREE_REGLES_PAR_DEFAUT;
    $('dialogue-cycle').showModal();
  }

  function activerCycle(evenement) {
    evenement.preventDefault();
    const debut = $('champ-cycle-debut').value;
    if (!debut || !$('champ-cycle-accord').checked) return;
    etat.cycle = TDA.cycle.creer({
      dernierDebut: debut > aujourdhuiTexte() ? aujourdhuiTexte() : debut,
      dureeCycle: Math.min(60, Math.max(15, Number($('champ-cycle-duree').value) || 28)),
      dureeRegles: Math.min(15, Math.max(1, Number($('champ-cycle-regles').value) || 5))
    });
    TDA.stockage.ecrireCycle(etat.cycle);
    TDA.push.planifierSynchro(etat.taches);
    $('dialogue-cycle').close();
    afficherReglageCycle();
    afficher();
    afficherBandeau('Suivi du cycle activé : tu le retrouves dans l\'onglet Agenda.');
  }

  async function desactiverCycle() {
    const ok = await demanderConfirmation('Désactiver le suivi du cycle ?',
      'Toutes tes dates et réponses seront effacées de ce téléphone. On ne pourra pas les récupérer.',
      'Désactiver et effacer');
    if (!ok) return;
    etat.cycle = null;
    TDA.stockage.ecrireCycle(null);
    TDA.push.planifierSynchro(etat.taches);   // retire les questions programmées
    afficherReglageCycle();
    afficher();
    afficherBandeau('Suivi du cycle désactivé, données effacées.');
  }

  // « Mes dates » : la liste des règles notées
  function ouvrirDatesCycle() {
    $('erreur-dates-cycle').hidden = true;
    $('champ-periode-debut').value = '';
    $('champ-periode-fin').value = '';
    $('champ-periode-debut').max = aujourdhuiTexte();
    $('champ-periode-fin').max = aujourdhuiTexte();
    afficherDatesCycle();
    $('dialogue-dates-cycle').showModal();
  }

  function afficherDatesCycle() {
    const jolie = j => TDA.cycle.versDate(j).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
    const regles = etat.cycle ? [...etat.cycle.regles].reverse() : [];
    $('liste-dates-cycle').innerHTML = regles.map(p => `
      <li>
        <span>${jolie(p.debut)} → ${p.fin ? jolie(p.fin) : 'en cours'}</span>
        <button type="button" class="bouton-texte" data-debut="${p.debut}" aria-label="Supprimer">🗑</button>
      </li>`).join('') || '<li class="aide">Aucune date.</li>';
  }

  function ajouterPeriodeCycle() {
    const debut = $('champ-periode-debut').value;
    const fin = $('champ-periode-fin').value || null;
    const erreur = !debut ? 'Indique le premier jour.'
      : debut > aujourdhuiTexte() ? 'Cette date est dans le futur.'
      : (fin && fin < debut) ? 'Le dernier jour est avant le premier.' : '';
    $('erreur-dates-cycle').textContent = erreur;
    $('erreur-dates-cycle').hidden = !erreur;
    if (erreur) return;
    modifierCycle(c => TDA.cycle.ajouterPeriode(c, debut, fin));
    $('champ-periode-debut').value = '';
    $('champ-periode-fin').value = '';
    afficherDatesCycle();
  }

  async function supprimerPeriodeCycle(evenement) {
    const bouton = evenement.target.closest('[data-debut]');
    if (!bouton) return;
    if (etat.cycle.regles.length <= 1) {
      afficherBandeau('Il faut garder au moins une date (sinon, désactive le suivi dans ⚙️).');
      return;
    }
    modifierCycle(c => TDA.cycle.supprimerPeriode(c, bouton.dataset.debut));
    afficherDatesCycle();
  }

  /* ------------------------------------------------------------------
     4. LES ACTIONS SUR LES TÂCHES
     ------------------------------------------------------------------ */

  function faire(id) {
    const t = trouverTache(id);
    if (t.recurrence) return faireRecurrente(t);
    t.faiteLe = new Date().toISOString();
    sauverEtAfficher();
    afficherBandeau('Bravo, une de moins ! 🎉', 'Annuler', () => defaire(id));
  }

  // Une tâche récurrente faite :
  // 1. on range une COPIE dans « Faites aujourd'hui » (l'historique) ;
  // 2. la tâche elle-même passe à sa prochaine date.
  // La copie garde l'état d'avant, pour pouvoir tout annuler.
  function faireRecurrente(t) {
    const maintenant = new Date();
    // Faite en avance (avant son rappel) → on part du rappel prévu ; sinon de maintenant.
    const depart = new Date(Math.max(maintenant, new Date(t.rappel)));
    const prochaine = TDA.recurrence.suivante(t.recurrence, depart);

    // Plus de date après celle-ci (fin du traitement…) : la tâche est simplement terminée.
    if (!prochaine) {
      t.faiteLe = maintenant.toISOString();
      sauverEtAfficher();
      return afficherBandeau('C\'était la dernière fois : terminé ! 🎉', 'Annuler', () => defaire(t.id));
    }

    const copie = structuredClone(t);
    copie.id = nouvelId();
    copie.recurrence = null;
    copie.serieId = t.id;                                   // lien vers la tâche d'origine
    copie.faiteLe = maintenant.toISOString();
    copie.avant = { titre: t.titre, rappel: t.rappel, echeance: t.echeance, rappelEnvoye: t.rappelEnvoye,
                    reporteJusqua: t.reporteJusqua, etapes: structuredClone(t.etapes || []) };
    etat.taches.push(copie);

    avancerRecurrente(t, prochaine, false);
    t.reporteJusqua = null;
    (t.etapes || []).forEach(e => { e.fait = false; });     // les étapes repartent à zéro

    sauverEtAfficher();
    afficherBandeau('Fait ! Prochaine fois : ' + dateLisible(t.rappel), 'Annuler', () => defaire(copie.id));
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
  // Si les rappels push sont activés, le serveur a déjà prévenu : on note le
  // rappel "déjà sonné". Sinon, l'appli le fera sonner une fois.
  // Renvoie true si quelque chose a changé.
  function rattraperRecurrentes(maintenant = new Date()) {
    let change = false;
    const dejaSonne = TDA.push.estActif();
    for (const t of etat.taches) {
      if (!t.recurrence || t.faiteLe || !t.rappel) continue;
      let prochaine = TDA.recurrence.suivante(t.recurrence, new Date(t.rappel));
      for (let securite = 0; prochaine && prochaine <= maintenant && securite < 1000; securite++) {
        avancerRecurrente(t, prochaine, dejaSonne);
        prochaine = TDA.recurrence.suivante(t.recurrence, prochaine);
        change = true;
      }
    }
    return change;
  }

  // « Pas maintenant » : une petite fenêtre propose de combien repousser
  // la tâche (1 h, 3 h, 6 h, 24 h : la liste est dans config.js).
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
    t.reporteJusqua = new Date(Date.now() + minutes * 60000).toISOString();
    // Reporter ne fait pas oublier : le rappel est reprogrammé à la fin du report.
    t.rappel = t.reporteJusqua;
    t.rappelEnvoye = false;
    sauverEtAfficher();
    afficherBandeau(`Reportée de ${dureeLisible(minutes)}.`, 'Annuler', () => reprendre(id));
  }

  function reprendre(id) {
    trouverTache(id).reporteJusqua = null;
    sauverEtAfficher();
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
      case 'modifier':  ouvrirFormulaire(id); break;
      case 'raisons':   $('raisons-' + id).hidden = !$('raisons-' + id).hidden; break;
      case 'etape':     cocherEtape(id, Number(bouton.dataset.etape)); break;
      case 'exemple':   chargerExemple(); break;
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

  // Des tâches d'exemple, pour présenter l'appli sans tout saisir.
  function chargerExemple() {
    const dans = (heures) => new Date(Date.now() + heures * 3600000).toISOString();
    const base = { rappelEnvoye: false, faiteLe: null, reporteJusqua: null };
    etat.taches = [
      { ...base, id: nouvelId(), titre: 'Envoyer le dossier de la CAF', etiquettes: ['important'], moment: 'partout',
        echeance: dans(20), duree: 30, rappel: dans(1), creeLe: dans(-72),
        etapes: [{ texte: 'Retrouver le dernier avis d\'imposition', fait: true },
                 { texte: 'Scanner les 3 justificatifs', fait: false },
                 { texte: 'Remplir le formulaire en ligne', fait: false },
                 { texte: 'Envoyer et noter le numéro de dossier', fait: false }] },
      { ...base, id: nouvelId(), titre: 'Préparer la présentation de lundi', etiquettes: ['important'], moment: 'travail',
        echeance: dans(24 * 6), duree: 120, rappel: dans(18), creeLe: dans(-30), etapes: [] },
      { ...base, id: nouvelId(), titre: 'Rappeler le plombier', etiquettes: ['urgent'], moment: 'partout',
        echeance: null, duree: 5, rappel: dans(2), creeLe: dans(-2), etapes: [] },
      { ...base, id: nouvelId(), titre: 'Choisir un cadeau pour Léa', etiquettes: ['important', 'agreable'], moment: 'perso',
        echeance: dans(24 * 12), duree: 30, rappel: dans(26), creeLe: dans(-5), etapes: [] },
      { ...base, id: nouvelId(), titre: 'Trier les photos du téléphone', etiquettes: ['agreable'], moment: 'perso',
        echeance: null, duree: 60, rappel: dans(48), creeLe: dans(-200), etapes: [] },
      { ...base, id: nouvelId(), titre: 'Répondre au mail du club de sport', etiquettes: [], moment: 'partout',
        echeance: dans(30), duree: 10, rappel: dans(3), creeLe: dans(-1), etapes: [] }
    ];
    // Deux tâches récurrentes : un médicament chaque matin, un anniversaire chaque année.
    const demain8h = new Date(); demain8h.setDate(demain8h.getDate() + 1); demain8h.setHours(8, 0, 0, 0);
    const anniv = new Date(); anniv.setDate(anniv.getDate() + 20); anniv.setHours(9, 0, 0, 0);
    etat.taches.push(
      { ...base, id: nouvelId(), titre: 'Prendre le traitement du matin', etiquettes: ['important'], moment: 'partout',
        echeance: null, duree: 5, rappel: demain8h.toISOString(), creeLe: dans(-100), etapes: [],
        recurrence: { unite: 'jour', intervalle: 1, jours: [], ancre: demain8h.toISOString() } },
      { ...base, id: nouvelId(), titre: 'Souhaiter l\'anniversaire de Léa', etiquettes: ['important', 'agreable'], moment: 'perso',
        echeance: null, duree: 5, rappel: anniv.toISOString(), creeLe: dans(-100), etapes: [],
        recurrence: { unite: 'an', intervalle: 1, jours: [], ancre: anniv.toISOString() } }
    );
    etat.voirTout = true;
    $('voir-tout').checked = true;
    sauverEtAfficher();
    afficherBandeau('Exemple chargé (8 tâches, dont 2 récurrentes). « Tous les moments » est activé.');
  }

  /* ------------------------------------------------------------------
     5. LE FORMULAIRE "AJOUTER / MODIFIER"
     ------------------------------------------------------------------ */

  function ouvrirFormulaire(id = null) {
    etat.tacheEnEdition = id;
    const t = id ? trouverTache(id) : null;

    $('titre-dialogue-tache').textContent = t ? 'Modifier la tâche' : 'Nouvelle tâche';
    $('bouton-supprimer').hidden = !t;
    $('bouton-supprimer').dataset.confirmer = '';
    $('bouton-supprimer').textContent = 'Supprimer';
    $('champ-titre').value = t ? t.titre : '';

    // Les étiquettes à cocher ("Nouveau" n'y figure pas : il est automatique).
    $('choix-etiquettes').innerHTML = TDA.config.ETIQUETTES.map(e => {
      const coche = t ? t.etiquettes.includes(e.id) : false;
      return `<label style="--c:${e.couleur}"><input type="checkbox" value="${e.id}" ${coche ? 'checked' : ''}>${e.emoji} ${e.nom}</label>`;
    }).join('');

    // Le moment : par défaut, le moment en cours (sinon "N'importe quand").
    const actifs = TDA.moments.actifs(etat.moments);
    const momentParDefaut = actifs[1] || 'partout';
    $('champ-moment').innerHTML = TDA.moments.tous(etat.moments)
      .map(m => `<option value="${m.id}">${m.emoji} ${proteger(m.nom)}</option>`).join('');
    $('champ-moment').value = t ? t.moment : momentParDefaut;

    $('champ-echeance').value = t ? versChampDate(t.echeance) : '';
    $('champ-duree').value = t && t.duree ? String(t.duree) : '';
    $('aide-decouper').hidden = !(t && t.duree >= 60);
    // Les étapes : une par ligne dans la zone de texte
    $('champ-etapes').value = t && t.etapes ? t.etapes.map(e => e.texte).join('\n') : '';
    // Les repères d'échéance (« Aujourd'hui », « Cette semaine »...)
    $('raccourcis-echeance').innerHTML = TDA.config.HORIZONS
      .map(h => `<button type="button" data-horizon="${h.id}">${h.nom}</button>`).join('');
    // Rappel FACULTATIF (décision du 29/11) : « Pas de rappel » pour une
    // nouvelle tâche ; sinon X heures / X jours avant l'échéance, ou une date.
    // (Une tâche récurrente garde toujours son rappel : ses dates en dépendent.)
    const rappelActif = t && t.rappel && (!t.rappelEnvoye || t.recurrence);
    const type = !rappelActif ? '' : (t.rappelAvant && t.echeance ? 'avant' : 'date');
    $('champ-type-rappel').value = type;
    $('champ-rappel-nombre').value = t && t.rappelAvant ? t.rappelAvant.nombre : 1;
    $('champ-rappel-unite').value = t && t.rappelAvant ? t.rappelAvant.unite : 'heure';
    $('champ-rappel').value = rappelActif ? versChampDate(t.rappel) : '';
    majChampsRappel();
    afficherRepetition(t ? t.recurrence : null);
    // "Répéter" ne sert qu'à personnaliser une tâche existante :
    // pour en créer une, il y a l'assistant « 🔁 Rappel récurrent ».
    $('bloc-repetition').hidden = !t;
    // Une tâche d'une série (prises d'un médicament, anniversaire + cadeau) :
    // on propose aussi de supprimer toute la série d'un coup.
    const serie = t && t.groupe ? etat.taches.filter(x => x.groupe === t.groupe && !x.faiteLe) : [];
    $('bouton-supprimer-serie').hidden = serie.length < 2;
    $('bouton-supprimer-serie').textContent = `Supprimer toute la série (${serie.length})`;

    $('dialogue-tache').showModal();
    $('champ-titre').focus();
  }

  function enregistrerFormulaire(evenement) {
    evenement.preventDefault(); // empêche le rechargement de la page
    const titre = $('champ-titre').value.trim();
    if (!titre) return;
    // Le rappel : facultatif, mais il doit être cohérent.
    const lecture = lireRappel();
    if (lecture.erreur) {
      afficherBandeau(lecture.erreur);
      return;
    }
    // … et nécessaire pour une tâche qui se répète (ses dates en partent).
    if (!lecture.rappel && $('champ-repetition').value) {
      afficherBandeau('Pour répéter une tâche, choisis quand te le rappeler.');
      $('champ-type-rappel').focus();
      return;
    }

    const donnees = {
      titre,
      etiquettes: [...$('choix-etiquettes').querySelectorAll('input:checked')].map(i => i.value),
      moment: $('champ-moment').value,
      echeance: depuisChampDate($('champ-echeance').value),
      duree: $('champ-duree').value ? Number($('champ-duree').value) : null,
      rappel: lecture.rappel,
      rappelAvant: lecture.rappelAvant   // { nombre, unite } ou null (pour s'en souvenir en modifiant)
    };

    // La répétition : elle part de la date du rappel (l'"ancre").
    // Si on modifie une tâche sans toucher au rappel, on garde l'ancre d'origine
    // (sinon un report "Pas maintenant" décalerait toutes les dates suivantes).
    const ancienne = etat.tacheEnEdition ? trouverTache(etat.tacheEnEdition) : null;
    donnees.recurrence = lireRepetition(donnees.rappel);
    if (donnees.recurrence && ancienne && ancienne.recurrence && ancienne.rappel === donnees.rappel) {
      donnees.recurrence.ancre = ancienne.recurrence.ancre;
    }
    // "Toutes les semaines le lundi" avec un rappel un mardi : on cale le
    // premier rappel sur le prochain jour coché.
    const r = donnees.recurrence;
    if (r && r.unite === 'semaine' && r.jours.length && !r.jours.includes(new Date(donnees.rappel).getDay())) {
      const premiere = TDA.recurrence.suivante(r, new Date(new Date(donnees.rappel).getTime() - 1));
      donnees.rappel = premiere.toISOString();
      r.ancre = donnees.rappel;
    }

    // Les étapes : on garde l'état "fait" des lignes qui n'ont pas changé.
    const anciennes = etat.tacheEnEdition ? (trouverTache(etat.tacheEnEdition).etapes || []) : [];
    donnees.etapes = $('champ-etapes').value.split('\n').map(l => l.trim()).filter(Boolean)
      .map(texte => ({ texte, fait: Boolean(anciennes.find(a => a.texte === texte && a.fait)) }));

    if (etat.tacheEnEdition) {
      const t = trouverTache(etat.tacheEnEdition);
      if (donnees.rappel !== t.rappel) t.rappelEnvoye = false; // nouveau rappel → il pourra sonner
      Object.assign(t, donnees);                                // copie les nouveaux champs
    } else {
      etat.taches.push({
        id: nouvelId(),
        ...donnees,
        rappelEnvoye: false,
        creeLe: new Date().toISOString(),
        faiteLe: null,
        reporteJusqua: null
      });
    }

    // Premier rappel programmé → on propose d'activer les notifications.
    if (donnees.rappel && TDA.rappels.disponibles() && Notification.permission === 'default') {
      TDA.rappels.demanderAutorisation();
    }

    $('dialogue-tache').close();
    sauverEtAfficher();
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
    const intervalle = Math.min(99, Math.max(1, Math.floor(Number($('champ-intervalle').value) || 1)));
    const finTexte = $('champ-fin-repetition').value;   // vide = pas d'arrêt prévu
    const fin = finTexte ? TDA.recurrence.finDeJournee(new Date(finTexte + 'T12:00')).toISOString() : null;
    return { unite, intervalle, jours, ancre: rappelIso, fin };
  }

  /* ------------------------------------------------------------------
     5 bis. L'ASSISTANT « RAPPEL RÉCURRENT » (modèles dans js/modeles.js)
     ------------------------------------------------------------------ */
  let modeleChoisi = null;

  // Étape 1 : les cartes des modèles
  function ouvrirAssistant() {
    modeleChoisi = null;
    $('titre-recurrent').textContent = 'Nouveau rappel récurrent';
    $('etape-modeles').innerHTML = TDA.modeles.liste.map(m => `
      <button type="button" class="carte-modele" data-modele="${m.id}">
        <span class="emoji-modele">${m.emoji}</span>
        <strong>${m.nom}</strong>
        <span>${m.exemples}</span>
      </button>`).join('');
    $('etape-modeles').hidden = false;
    $('etape-questions').hidden = true;
    $('bouton-retour-modeles').hidden = true;
    $('bouton-creer-recurrent').hidden = true;
    $('dialogue-recurrent').showModal();
  }

  // Étape 2 : les questions du modèle choisi
  function choisirModele(id) {
    modeleChoisi = TDA.modeles.trouver(id);
    $('titre-recurrent').textContent = modeleChoisi.emoji + ' ' + modeleChoisi.nom;
    $('description-modele').textContent = modeleChoisi.description;
    $('champs-modele').innerHTML = modeleChoisi.champs.map(htmlChamp).join('');
    $('etape-modeles').hidden = true;
    $('etape-questions').hidden = false;
    $('bouton-retour-modeles').hidden = false;
    $('bouton-creer-recurrent').hidden = false;
    majQuestions();
    const premier = $('champs-modele').querySelector('input[type="text"]');
    if (premier) premier.focus();
  }

  // La valeur par défaut d'un champ (une valeur, ou une fonction qui la calcule)
  function valeurParDefaut(champ) {
    return typeof champ.defaut === 'function' ? champ.defaut() : champ.defaut;
  }

  // Fabrique le HTML d'UNE question, selon son type.
  // Chaque bloc porte data-bloc="id" (pour pouvoir le cacher : option "si").
  function htmlChamp(c) {
    const d = valeurParDefaut(c);
    const aide = c.aide ? `<span class="aide">${c.aide}</span>` : '';
    const titre = c.label ? `<span>${c.label}</span>` : '';
    switch (c.type) {
      case 'texte':
        return `<label class="champ" data-bloc="${c.id}">${titre}
          <input type="text" data-champ="${c.id}" maxlength="120" placeholder="${proteger(c.placeholder || '')}" autocomplete="off">${aide}</label>`;
      case 'date':
        return `<label class="champ" data-bloc="${c.id}">${titre}<input type="date" data-champ="${c.id}" value="${d || ''}">${aide}</label>`;
      case 'heure':
        return `<label class="champ" data-bloc="${c.id}">${titre}<input type="time" data-champ="${c.id}" value="${d || '09:00'}">${aide}</label>`;
      case 'nombre':
        return `<label class="champ" data-bloc="${c.id}">${titre}
          <span class="ligne-nombre"><input type="number" inputmode="numeric" data-champ="${c.id}" min="${c.min || 1}" max="${c.max || 99}" value="${d || 1}"> ${c.suffixe || ''}</span>${aide}</label>`;
      case 'choix':
        return `<fieldset class="champ" data-bloc="${c.id}">${c.label ? `<legend>${c.label}</legend>` : ''}
          <div class="choix-pilules">${c.options.map(([valeur, texte]) => `
            <label><input type="radio" name="modele-${c.id}" data-champ="${c.id}" value="${valeur}" ${valeur === d ? 'checked' : ''}>${texte}</label>`).join('')}
          </div>${aide}</fieldset>`;
      case 'jours':
        return `<fieldset class="champ" data-bloc="${c.id}"><legend>${c.label}</legend>
          <div class="choix-jours" data-jours="${c.id}">${ORDRE_JOURS.map(j => `
            <button type="button" class="jour ${j === new Date().getDay() ? 'actif' : ''}" data-jour="${j}"
                    aria-pressed="${j === new Date().getDay()}">${NOMS_JOURS[j]}</button>`).join('')}</div>${aide}</fieldset>`;
      case 'heures':
        return `<fieldset class="champ" data-bloc="${c.id}"><legend>${c.label}</legend>
          <div class="liste-heures" data-heures="${c.id}"></div>${aide}</fieldset>`;
      case 'moment':
        return `<label class="champ" data-bloc="${c.id}">${titre}
          <select data-champ="${c.id}">${TDA.moments.tous(etat.moments).map(m =>
            `<option value="${m.id}" ${m.id === d ? 'selected' : ''}>${m.emoji} ${proteger(m.nom)}</option>`).join('')}</select></label>`;
      case 'etiquettes':
        return `<fieldset class="champ" data-bloc="${c.id}"><legend>${c.label}</legend>
          <div class="choix-etiquettes" data-etiquettes="${c.id}">${TDA.config.ETIQUETTES.map(e =>
            `<label style="--c:${e.couleur}"><input type="checkbox" value="${e.id}">${e.emoji} ${e.nom}</label>`).join('')}</div></fieldset>`;
    }
    return '';
  }

  // Lit la réponse d'une question (texte, nombre, liste de jours…)
  function lireChamp(c) {
    const zone = $('champs-modele');
    switch (c.type) {
      case 'choix': {
        const coche = zone.querySelector(`[data-champ="${c.id}"]:checked`);
        return coche ? coche.value : valeurParDefaut(c);
      }
      case 'nombre': {
        const el = zone.querySelector(`[data-champ="${c.id}"]`);
        return Math.min(c.max || 99, Math.max(c.min || 1, Math.floor(Number(el.value) || c.min || 1)));
      }
      case 'jours':
        return [...zone.querySelectorAll(`[data-jours="${c.id}"] .actif`)].map(b => Number(b.dataset.jour));
      case 'heures':
        return [...zone.querySelectorAll(`[data-heures="${c.id}"] input`)].map(i => i.value).filter(Boolean);
      case 'etiquettes':
        return [...zone.querySelectorAll(`[data-etiquettes="${c.id}"] input:checked`)].map(i => i.value);
      default: {
        const el = zone.querySelector(`[data-champ="${c.id}"]`);
        return el ? el.value.trim() : '';
      }
    }
  }

  function lireReponses() {
    const r = {};
    for (const c of modeleChoisi.champs) r[c.id] = lireChamp(c);
    return r;
  }

  // Une question est-elle visible ? (option "si" : { autreChamp: valeur })
  function estVisible(c, reponses) {
    if (!c.si) return true;
    return Object.entries(c.si).every(([id, valeur]) => reponses[id] === valeur);
  }

  // Après chaque réponse : on montre/cache les questions conditionnelles,
  // et on ajuste la liste des heures au nombre de prises.
  function majQuestions() {
    if (!modeleChoisi) return;
    const r = lireReponses();
    for (const c of modeleChoisi.champs) {
      $('champs-modele').querySelector(`[data-bloc="${c.id}"]`).hidden = !estVisible(c, r);
      if (c.type === 'heures') {
        const zone = $('champs-modele').querySelector(`[data-heures="${c.id}"]`);
        const n = Number(r[c.selon]) || 1;
        const actuelles = [...zone.querySelectorAll('input')].map(i => i.value);
        if (actuelles.length !== n) {
          const proposees = c.proposees(n) || [];
          // On garde les heures déjà saisies, on complète avec les heures proposées.
          zone.innerHTML = Array.from({ length: n }, (_, i) =>
            `<label class="heure-prise"><span>${n > 1 ? 'Prise ' + (i + 1) : 'Heure'}</span>
              <input type="time" value="${(n === actuelles.length ? actuelles[i] : null) || proposees[i] || '09:00'}"></label>`).join('');
        }
      }
    }
  }

  // Vérifie les réponses obligatoires ; renvoie un message d'erreur ou null.
  function verifierReponses(r) {
    for (const c of modeleChoisi.champs) {
      if (!c.requis || !estVisible(c, r)) continue;
      const v = r[c.id];
      if (Array.isArray(v) ? !v.length : !v) {
        return `Il manque une réponse : « ${c.label || c.id} ».`;
      }
    }
    return null;
  }

  // "Créer" : le modèle fabrique les tâches, on les ajoute à la liste.
  function creerRecurrent(evenement) {
    evenement.preventDefault();
    const r = lireReponses();
    const erreur = verifierReponses(r);
    if (erreur) return afficherBandeau(erreur);

    let nouvelles;
    try { nouvelles = modeleChoisi.construire(r); }
    catch (e) { return afficherBandeau(e.message); }

    // Plusieurs tâches créées ensemble (prises d'un médicament, anniversaire
    // + cadeau) forment une "série" : on pourra les supprimer d'un coup.
    const groupe = nouvelles.length > 1 ? 'g-' + nouvelId() : null;
    const maintenant = new Date().toISOString();
    for (const t of nouvelles) {
      etat.taches.push({ id: nouvelId(), ...t, groupe, rappelEnvoye: false, creeLe: maintenant, faiteLe: null, reporteJusqua: null });
    }
    if (TDA.rappels.disponibles() && Notification.permission === 'default') TDA.rappels.demanderAutorisation();

    $('dialogue-recurrent').close();
    sauverEtAfficher();
    const prochain = nouvelles.map(t => t.rappel).sort()[0];
    afficherBandeau(`${pluriel(nouvelles.length, 'rappel')} créé${nouvelles.length > 1 ? 's' : ''} 🔁 Prochain : ${dateLisible(prochain)}`);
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
    const ecartMs = nombre * (unite === 'jour' ? 24 * 3600000 : 3600000);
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

  /* ------------------------------------------------------------------
     6. LES RÉGLAGES (moments de vie, notifications, sauvegarde)
     ------------------------------------------------------------------ */

  const NOMS_JOURS = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
  const ORDRE_JOURS = [1, 2, 3, 4, 5, 6, 0]; // on affiche du lundi au dimanche

  function ouvrirReglages() {
    momentsBrouillon = structuredClone(etat.moments);
    afficherEditeurMoments();
    afficherEtatNotifications();
    afficherEtatSauvegarde();
    afficherReglageVerrou();
    afficherReglageCycle();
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
      case 'ajouter-plage': moment.plages.push({ jours: [1, 2, 3, 4, 5], debut: '09:00', fin: '17:00' }); break;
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
    const couleurs = ['#0c8599', '#9c36b5', '#f08c00', '#5c940d', '#c2255c'];
    momentsBrouillon.push({
      id: 'm-' + nouvelId(), nom: 'Nouveau moment', emoji: '📌',
      couleur: couleurs[momentsBrouillon.length % couleurs.length],
      plages: [{ jours: [6, 0], debut: '10:00', fin: '12:00' }]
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

  function afficherEtatNotifications() {
    // Dans l'appli Android, les notifications sont gérées par Android (bloc caché).
    $('bloc-notifications-web').hidden = TDA.natif.estNatif();
    const textes = {
      granted: '✅ Notifications activées (elles sonnent quand l\'appli est ouverte ou en arrière-plan récent).',
      denied: '🚫 Notifications refusées. Réactive-les dans les réglages du navigateur ; en attendant, un bandeau s\'affiche dans l\'appli.',
      default: 'Les notifications ne sont pas encore activées.'
    };
    const permission = TDA.rappels.disponibles() ? Notification.permission : 'indisponible';
    $('etat-notifications').textContent = textes[permission] || 'Ce navigateur ne gère pas les notifications.';
    $('bouton-notifications').hidden = permission !== 'default';
    afficherEtatPush();
  }

  // Le bloc "Rappels même appli fermée" des réglages
  function afficherEtatPush() {
    const actif = TDA.push.estActif();
    let message = '';
    const natif = TDA.natif.estNatif();
    if (natif) message = '📱 Appli Android : les rappels sont programmés directement sur le téléphone, sans Internet ni serveur.';
    else if (!TDA.push.serveurConfigure()) message = '⏳ Bientôt disponible.';
    else if (actif) message = '✅ Activé sur cet appareil.';
    else if (!TDA.push.compatible()) message = 'Non disponible dans ce navigateur. Sur iPhone : ajoute d\'abord l\'appli à l\'écran d\'accueil (voir « Installer l\'appli »).';
    $('etat-push').textContent = message;
    $('zone-activer-push').hidden = actif || !TDA.push.serveurConfigure() || !TDA.push.compatible();
    $('zone-desactiver-push').hidden = !actif;
    $('zone-serveur-push').hidden = natif;          // pas de serveur dans l'appli Android
    $('zone-alarmes-exactes').hidden = true;
    if (natif) {
      TDA.natif.alarmesExactes().then(ok => { $('zone-alarmes-exactes').hidden = ok; });
    }
    if (actif) {
      const etatPush = TDA.push.lireEtat();
      $('push-masquer-titres-actif').checked = Boolean(etatPush.masquerTitres);
      // La dernière synchronisation : OK (✅) ou le problème rencontré (⚠️)
      const s = etatPush.derniereSynchro;
      $('etat-synchro-push').textContent = s
        ? `${s.ok ? '✅' : '⚠️'} ${natif ? 'Dernière vérification' : 'Dernière synchronisation'} : ${dateLisible(s.quand)}${s.message ? ' — ' + s.message : ''}`
        : 'Pas encore synchronisé.';
    }
  }

  // GARDE-FOU : vérifie que les rappels appli fermée fonctionnent toujours.
  // Si le téléphone a retiré la permission de notifications, on affiche
  // un bandeau rouge en haut de l'écran principal, avec un bouton pour
  // tout réactiver d'un toucher. Fonctionne sur tous les téléphones :
  // on ne regarde que ce que le navigateur dit réellement.
  async function verifierRappels() {
    const resultat = await TDA.push.verifier(etat.taches);
    $('alerte-rappels').hidden = resultat !== 'coupe';
  }

  async function reactiverRappels() {
    const bouton = $('bouton-reactiver-rappels');
    bouton.disabled = true;
    try {
      await TDA.push.reactiver(etat.taches);
      $('alerte-rappels').hidden = true;
      afficherBandeau('Rappels réactivés 🔔 Ils arriveront même appli fermée.');
    } catch (e) {
      afficherBandeau(e.message);
    }
    bouton.disabled = false;
  }

  // "Envoyer une notification de test" : le serveur l'envoie dans la minute.
  async function testerPush() {
    const bouton = $('bouton-tester-push');
    bouton.disabled = true;
    try {
      await TDA.push.tester(etat.taches);
      afficherBandeau('Notification de test demandée : elle arrive dans moins d\'une minute. Tu peux fermer l\'appli.');
    } catch (e) {
      afficherBandeau('Test impossible : ' + e.message);
    }
    bouton.disabled = false;
    afficherEtatPush();
  }

  async function activerPush() {
    const bouton = $('bouton-activer-push');
    bouton.disabled = true;
    try {
      await TDA.push.activer(etat.taches, $('push-masquer-titres').checked);
      afficherBandeau('Rappels activés, même appli fermée. 🔔');
    } catch (e) {
      afficherBandeau(e.message);
    }
    bouton.disabled = false;
    afficherEtatNotifications();
  }

  async function desactiverPush() {
    await TDA.push.desactiver();
    afficherBandeau('Rappels push désactivés, données effacées du serveur.');
    afficherEtatNotifications();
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

  /* ---------- La sauvegarde dans un fichier ----------
     Les tâches ne sont que sur l'appareil. Pour ne pas les perdre (navigateur
     vidé, changement de téléphone), on fabrique un petit fichier texte (JSON)
     que la personne range où elle veut, puis "Restaurer" le relit. */

  // Nombre de jours entiers écoulés depuis une date ISO (null si pas de date).
  function joursDepuis(iso) {
    if (!iso) return null;
    return Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  }

  // Le petit texte "Dernière sauvegarde : …" dans les réglages.
  function afficherEtatSauvegarde() {
    const jours = joursDepuis(TDA.stockage.lireDerniereSauvegarde());
    let message;
    if (jours === null) message = '⚠️ Aucune sauvegarde pour l\'instant.';
    else if (jours === 0) message = '✅ Dernière sauvegarde : aujourd\'hui.';
    else if (jours === 1) message = '✅ Dernière sauvegarde : hier.';
    else message = (jours > TDA.config.SAUVEGARDE_RAPPEL_JOURS ? '⚠️' : '✅')
      + ' Dernière sauvegarde : il y a ' + jours + ' jours.';
    $('etat-sauvegarde').textContent = message;
  }

  // Bouton "Sauvegarder".
  // 1. Sur téléphone, on ouvre le menu "Partager" : la personne envoie le
  //    fichier vers Drive, ses e-mails, WhatsApp… (navigator.share).
  // 2. Sinon (ordinateur, vieux navigateur), on le télécharge.
  async function exporter() {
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

    // Certains téléphones refusent de partager un .json : on tente alors un .txt
    // (même contenu ; "Restaurer" accepte les deux).
    const essais = [
      new File([texte], nom + '.json', { type: 'application/json' }),
      new File([texte], nom + '.txt', { type: 'text/plain' })
    ];
    const fichier = navigator.canShare ? essais.find(f => navigator.canShare({ files: [f] })) : null;

    if (fichier) {
      try {
        await navigator.share({ files: [fichier], title: 'Sauvegarde ' + TDA.config.NOM });
        sauvegardeReussie();
      } catch (e) {
        // "AbortError" = la personne a fermé le menu : ce n'est pas une erreur.
        if (e.name !== 'AbortError') telecharger(texte, nom + '.json');
      }
      return;
    }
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
  function importer(evenement) {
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

  // "3 tâches", "1 tâche"
  function pluriel(nombre, mot) {
    return nombre + ' ' + mot + (nombre > 1 ? 's' : '');
  }

  // Ouvre la fenêtre de confirmation et "promet" true (Confirmer) ou false (Annuler).
  // S'utilise ainsi : demanderConfirmation(...).then(ok => { if (ok) ... });
  function demanderConfirmation(titre, texte, texteBouton) {
    $('titre-confirmation').textContent = titre;
    $('texte-confirmation').textContent = texte;
    $('bouton-confirmation-oui').textContent = texteBouton;
    const dialogue = $('dialogue-confirmation');
    return new Promise(resoudre => {
      const repondre = (reponse) => { dialogue.close(); resoudre(reponse); };
      $('bouton-confirmation-oui').onclick = () => repondre(true);
      $('bouton-confirmation-non').onclick = () => repondre(false);
      dialogue.oncancel = () => resoudre(false); // touche "retour" / Échap
      dialogue.showModal();
    });
  }

  // Remplace les données par celles de la sauvegarde, puis redessine.
  function restaurer(donnees) {
    TDA.stockage.importer(donnees);
    etat.taches = TDA.stockage.lireTaches();
    etat.moments = TDA.stockage.lireMoments();
    TDA.push.planifierSynchro(etat.taches); // met à jour les rappels push s'ils sont activés
    $('dialogue-reglages').close();
    afficher();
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
    afficherBandeau('Pense à sauvegarder tes tâches si tu as 2 min devant toi 💾', 'Sauvegarder', exporter);
  }

  /* ------------------------------------------------------------------
     7. LE DÉMARRAGE
     ------------------------------------------------------------------ */

  function brancherEvenements() {
    $('maintenant').addEventListener('click', surClicListe);
    $('liste').addEventListener('click', surClicListe);
    $('liste-reportees').addEventListener('click', surClicListe);
    $('liste-faites').addEventListener('click', surClicListe);

    $('bouton-ajouter').addEventListener('click', () => ouvrirFormulaire());
    $('formulaire-tache').addEventListener('submit', enregistrerFormulaire);
    $('bouton-annuler').addEventListener('click', () => $('dialogue-tache').close());
    $('bouton-supprimer').addEventListener('click', supprimerTache);
    // Le rappel : on met à jour l'aperçu à chaque changement (y compris l'échéance)
    ['champ-type-rappel', 'champ-rappel-nombre', 'champ-rappel-unite', 'champ-rappel', 'champ-echeance']
      .forEach(id => $(id).addEventListener('input', majChampsRappel));
    $('champ-type-rappel').addEventListener('change', majChampsRappel);
    $('raccourcis-echeance').addEventListener('click', e => {
      const b = e.target.closest('[data-horizon]');
      if (b) { $('champ-echeance').value = dateHorizon(b.dataset.horizon); majChampsRappel(); }
    });
    $('champ-duree').addEventListener('change', e => { $('aide-decouper').hidden = Number(e.target.value) < 60; });
    $('champ-repetition').addEventListener('change', majChampsRepetition);
    $('champ-intervalle').addEventListener('input', majChampsRepetition);
    $('choix-jours-repetition').addEventListener('click', e => {
      const b = e.target.closest('[data-jour-repetition]');
      if (!b) return;
      b.classList.toggle('actif');
      b.setAttribute('aria-pressed', b.classList.contains('actif'));
    });
    $('liste-recurrentes').addEventListener('click', surClicListe);
    $('bouton-supprimer-serie').addEventListener('click', supprimerSerie);

    // L'assistant « Rappel récurrent »
    $('bouton-ajouter-recurrent').addEventListener('click', ouvrirAssistant);
    $('etape-modeles').addEventListener('click', e => {
      const carte = e.target.closest('[data-modele]');
      if (carte) choisirModele(carte.dataset.modele);
    });
    $('champs-modele').addEventListener('click', e => {
      const jour = e.target.closest('[data-jour]');
      if (!jour) return;
      jour.classList.toggle('actif');
      jour.setAttribute('aria-pressed', jour.classList.contains('actif'));
    });
    $('champs-modele').addEventListener('change', majQuestions);
    $('bouton-retour-modeles').addEventListener('click', ouvrirAssistant);
    $('bouton-annuler-recurrent').addEventListener('click', () => $('dialogue-recurrent').close());
    $('formulaire-recurrent').addEventListener('submit', creerRecurrent);

    $('voir-tout').addEventListener('change', e => { etat.voirTout = e.target.checked; afficher(); });

    $('bouton-reglages').addEventListener('click', ouvrirReglages);
    $('editeur-moments').addEventListener('click', surClicReglages);
    $('editeur-moments').addEventListener('input', surSaisieReglages);
    $('bouton-nouveau-moment').addEventListener('click', nouveauMoment);
    $('bouton-enregistrer-reglages').addEventListener('click', enregistrerReglages);
    $('bouton-fermer-reglages').addEventListener('click', () => $('dialogue-reglages').close());
    $('bouton-notifications').addEventListener('click', async () => {
      // Rappels appli fermée déjà activés : on réactive TOUT (permission + abonnement).
      if (TDA.push.estActif()) await reactiverRappels();
      else await TDA.rappels.demanderAutorisation();
      afficherEtatNotifications();
    });
    $('bouton-activer-push').addEventListener('click', activerPush);
    $('bouton-desactiver-push').addEventListener('click', desactiverPush);
    $('bouton-tester-push').addEventListener('click', testerPush);
    $('bouton-reactiver-rappels').addEventListener('click', reactiverRappels);
    $('bouton-alarmes-exactes').addEventListener('click', async () => {
      await TDA.natif.ouvrirReglageAlarmesExactes();   // ouvre le réglage Android
    });
    $('push-masquer-titres-actif').addEventListener('change', e =>
      TDA.push.changerMasquage(etat.taches, e.target.checked).catch(err => afficherBandeau(err.message)));
    $('bouton-annuler-report').addEventListener('click', () => $('dialogue-report').close());
    $('choix-verrou').addEventListener('change', changerVerrou);
    $('bouton-changer-code').addEventListener('click', changerCodeVerrou);
    $('choix-biometrie').addEventListener('change', changerBiometrie);
    $('bouton-exporter').addEventListener('click', exporter);

    // Les onglets, l'agenda et le suivi du cycle
    $('onglet-taches').addEventListener('click', () => changerOnglet('taches'));
    $('onglet-agenda').addEventListener('click', () => changerOnglet('agenda'));
    $('vue-agenda').addEventListener('click', surClicAgenda);
    $('question-cycle').addEventListener('click', surClicQuestionCycle);
    $('bouton-activer-cycle').addEventListener('click', ouvrirActivationCycle);
    $('bouton-annuler-cycle').addEventListener('click', () => $('dialogue-cycle').close());
    $('formulaire-cycle').addEventListener('submit', activerCycle);
    $('bouton-desactiver-cycle').addEventListener('click', desactiverCycle);
    $('bouton-ajouter-periode').addEventListener('click', ajouterPeriodeCycle);
    $('liste-dates-cycle').addEventListener('click', supprimerPeriodeCycle);
    $('bouton-fermer-dates-cycle').addEventListener('click', () => $('dialogue-dates-cycle').close());
    $('choix-widget-titres').addEventListener('change', e => {
      etat.reglages.widgetTitres = e.target.checked;   // appliqué tout de suite
      TDA.stockage.ecrireReglages(etat.reglages);
      afficher();
    });
    $('champ-importer').addEventListener('change', importer);

    // Quand on revient sur l'appli (onglet ou téléphone rallumé) : on rafraîchit.
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) return;
      tic();
      verifierRappels(); // retour dans l'appli : on revérifie les rappels push
    });
  }

  // Exécuté régulièrement : rappels + changement de moment de vie.
  function tic() {
    const rattrape = rattraperRecurrentes();
    const sonne = TDA.rappels.verifier(etat.taches);
    if (rattrape) TDA.push.planifierSynchro(etat.taches);   // nouvelles dates → serveur à jour
    if (rattrape || sonne) TDA.stockage.ecrireTaches(etat.taches);
    afficher();
  }

  // Affiche la version de l'appli en bas de page (ex. « Version tda-v11 »).
  // Elle est lue dans le cache créé par sw.js, qui porte le nom de VERSION :
  // ainsi il n'y a qu'un seul endroit où écrire le numéro.
  function afficherVersion() {
    if (!('caches' in window)) return;
    caches.keys()
      .then(noms => {
        // Le plus grand numéro (tri par nombre : v10 passe après v9)
        const numero = n => Number(n.replace('tda-v', '')) || 0;
        const version = noms.filter(n => n.startsWith('tda-v')).sort((a, b) => numero(a) - numero(b)).pop();
        if (version) $('version-appli').textContent = 'Version ' + version;
      })
      .catch(() => {});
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
    // Quand une nouvelle version vient de s'installer, on met le numéro à jour.
    if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('controllerchange', afficherVersion);

    $('lien-avis').href = TDA.config.LIEN_AVIS;
    // Au démarrage : vérifie l'abonnement push (et le répare si besoin),
    // puis envoie les rappels à jour au serveur.
    verifierRappels();

    if (TDA.config.LIEN_DON) {
      $('lien-don').href = TDA.config.LIEN_DON;
      $('lien-don').hidden = false;
    }

    brancherEvenements();
    tic();
    setInterval(tic, TDA.config.INTERVALLE_RAPPELS_MS);

    // Protection des données : on demande au navigateur de ne pas les effacer
    // de lui-même, et on propose une sauvegarde si la dernière est ancienne.
    TDA.stockage.demanderPersistance();
    setTimeout(proposerSauvegarde, 3000); // après 3 s, pour ne pas tout montrer d'un coup

    // Le "service worker" (sw.js) permet l'installation et le hors-ligne.
    // Il ne fonctionne que si la page est servie par un serveur web (http/https),
    // pas en double-cliquant sur le fichier : d'où cette vérification.
    // Inutile dans l'appli Android : les fichiers sont déjà dans l'appli.
    if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !TDA.natif.estNatif()) {
      navigator.serviceWorker.register('sw.js').catch(e => console.warn('Service worker :', e));
    }
  }

  // On lance tout quand la page est prête.
  document.addEventListener('DOMContentLoaded', demarrer);

  // Ce qu'on rend accessible aux autres fichiers (rappels.js utilise afficherBandeau).
  return { afficherBandeau };
})();
