/* =====================================================================
   ecran-agenda.js — L'ONGLET AGENDA ET LE SUIVI DU CYCLE (ÉCRAN)
   ---------------------------------------------------------------------
   Changer d'onglet, dessiner l'Agenda, réagir à ses clics ; la question
   du jour du cycle, l'activation / la désactivation, « Mes dates ».
   Les calculs sont dans agenda.js et cycle.js ; ici, l'écran et les clics.
   ===================================================================== */

window.TDA = window.TDA || {};

TDA.ecranAgenda = (function () {

  // Le socle commun (état, raccourcis, petits outils d'affichage) : voir ecran-commun.js
  const { $, afficherBandeau, aujourdhuiTexte, borner, demanderConfirmation, etat } = TDA.ecran;


  function changerOnglet(onglet) {
    etat.onglet = onglet;
    for (const nom of ['taches', 'agenda']) {
      const actif = nom === onglet;
      $('onglet-' + nom).classList.toggle('actif', actif);
      $('onglet-' + nom).setAttribute('aria-selected', actif);
      $('vue-' + nom).hidden = !actif;
    }
    TDA.ecranListe.afficher();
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
      const d = TDA.outils.versDate(a.jourChoisi || aujourdhuiTexte());
      if (a.mode === 'semaine') d.setDate(d.getDate() + 7 * sens);
      else d.setMonth(d.getMonth() + sens, 1);
      a.jourChoisi = TDA.outils.texteDuJour(d);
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
      case 'modifier': TDA.ecranFormulaire.ouvrirFormulaire(bouton.dataset.id); return;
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
    TDA.natif.planifier(etat.taches);   // reprogramme aussi les questions du cycle
    TDA.ecranListe.afficher();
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
    // Noms des tâches (widget + notification) et notification « tâche du
    // moment » : activés PAR DÉFAUT (seul « false », case décochée, les coupe).
    $('choix-widget-titres').checked = etat.reglages.widgetTitres !== false;
    $('choix-en-cours-actif').checked = etat.reglages.enCoursActif !== false;
    // Délai de retour après un balayage (liste dans config.js, 10 s par défaut)
    const E = TDA.config.EN_COURS;
    $('choix-retour-balayage').innerHTML = E.RETOUR_APRES_BALAYAGE
      .map(c => `<option value="${c.id}">${c.nom}${c.id === E.RETOUR_PAR_DEFAUT ? ' (conseillé)' : ''}</option>`).join('');
    $('choix-retour-balayage').value = etat.reglages.retourBalayage || E.RETOUR_PAR_DEFAUT;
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
    const C = TDA.config.CYCLE;
    etat.cycle = TDA.cycle.creer({
      dernierDebut: debut > aujourdhuiTexte() ? aujourdhuiTexte() : debut,
      dureeCycle: borner(Number($('champ-cycle-duree').value) || C.DUREE_CYCLE_PAR_DEFAUT, C.CYCLE_MIN, C.CYCLE_MAX),
      dureeRegles: borner(Number($('champ-cycle-regles').value) || C.DUREE_REGLES_PAR_DEFAUT, C.REGLES_MIN, C.REGLES_MAX)
    });
    TDA.stockage.ecrireCycle(etat.cycle);
    TDA.natif.planifier(etat.taches);
    $('dialogue-cycle').close();
    afficherReglageCycle();
    TDA.ecranListe.afficher();
    afficherBandeau('Suivi du cycle activé : tu le retrouves dans l\'onglet Agenda.');
  }

  async function desactiverCycle() {
    const ok = await demanderConfirmation('Désactiver le suivi du cycle ?',
      'Toutes tes dates et réponses seront effacées de ce téléphone. On ne pourra pas les récupérer.',
      'Désactiver et effacer');
    if (!ok) return;
    etat.cycle = null;
    TDA.stockage.ecrireCycle(null);
    TDA.natif.planifier(etat.taches);   // retire les questions programmées
    afficherReglageCycle();
    TDA.ecranListe.afficher();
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
    const jolie = j => TDA.outils.versDate(j).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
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

  // Branche les boutons de cet écran (appelé une fois au démarrage par app.js).
  function brancher() {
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
  }

  return { afficherAgenda, afficherQuestionCycle, afficherReglageCycle, brancher };
})();
