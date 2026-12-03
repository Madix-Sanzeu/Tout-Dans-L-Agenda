/* =====================================================================
   ecran-adaptation.js — « ON L'ADAPTE ? » ET L'ONGLET 🤝 « ENSEMBLE »
   ---------------------------------------------------------------------
   - la fenêtre « On l'adapte ? », ouverte par ecran-liste.js après
     plusieurs « Pas maintenant » sur la même tâche : « Qu'est-ce qui
     bloque ? », puis la petite question qui va avec ;
   - l'onglet 🤝 « Ensemble » : les tâches mises de côté pour être
     faites avec de l'aide (C'est fait, Prévenir, Remettre dans mes tâches) ;
   - le réglage de son rappel hebdomadaire (⚙️ → 🔔).
   Les calculs sont dans adaptation.js ; ici, seulement l'écran et les clics.
   ===================================================================== */

window.TDA = window.TDA || {};

TDA.ecranAdaptation = (function () {

  const { $, ORDRE_JOURS, afficherBandeau, dateLisible, etat, pluriel, proteger, sauverEtAfficher, trouverTache } = TDA.ecran;
  const A = () => TDA.config.ADAPTATION;
  const NOMS_JOURS_LONGS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

  // La fenêtre en cours : quelle tâche, quel blocage choisi.
  let enCours = { id: null, blocage: null };


  /* ------------------------------------------------------------------
     1. LA FENÊTRE « ON L'ADAPTE ? »
     ------------------------------------------------------------------ */

  // Appelé par ecran-liste.js après un « Pas maintenant ».
  // Rien ne s'ouvre si ce n'est pas le moment (voir adaptation.js, aProposer).
  function proposerSiBesoin(id) {
    const t = trouverTache(id);
    if (!t || !TDA.adaptation.aProposer(t)) return;
    TDA.adaptation.noterProposee(t);        // même si on choisit « Laisser comme ça »
    TDA.stockage.ecrireTaches(etat.taches);
    enCours = { id, blocage: null };
    $('texte-adaptation').textContent = `« ${t.titre} » revient souvent. Ce n'est pas un échec : elle est peut-être juste mal taillée. Qu'est-ce qui bloque ?`;
    $('etape-blocages').innerHTML = A().BLOCAGES.map(b =>
      `<button type="button" class="bouton-blocage" data-blocage="${b.id}"><span aria-hidden="true">${b.emoji}</span> ${b.nom}</button>`).join('');
    montrerEtape(false);
    $('dialogue-adaptation').showModal();
  }

  // Étape 1 (les blocages) ou étape 2 (la question)
  function montrerEtape(reponse) {
    $('etape-blocages').hidden = reponse;
    $('etape-reponse').hidden = !reponse;
    $('bouton-retour-adaptation').hidden = !reponse;
    $('bouton-valider-adaptation').hidden = !reponse;
  }

  // Les champs de l'étape 2, selon le type d'adaptation.
  function htmlChamps(b) {
    const champ = (id, exemple, etiquette) => `
      <label class="champ"><span>${etiquette}</span>
        <input type="text" id="${id}" maxlength="140" autocomplete="off" placeholder="${proteger(exemple)}">
      </label>`;
    if (b.type === 'si-alors') return champ('champ-adaptation-si', b.exemple, 'Si…') + champ('champ-adaptation-alors', b.exempleAlors, 'alors…');
    return champ('champ-adaptation-texte', b.exemple, b.type === 'aide' ? 'Prénom' : 'Ta réponse');
  }

  function choisirBlocage(evenement) {
    const bouton = evenement.target.closest('[data-blocage]');
    if (!bouton) return;
    const b = TDA.adaptation.trouverBlocage(bouton.dataset.blocage);
    if (b.type === 'supprimer') return supprimer(enCours.id);
    enCours.blocage = b.id;
    $('question-adaptation').textContent = b.question;
    $('champs-adaptation').innerHTML = htmlChamps(b);
    montrerEtape(true);
    const premier = $('champs-adaptation').querySelector('input');
    if (premier) premier.focus();
  }

  const lireChamp = id => ($(id) ? $(id).value : '');

  function valider(evenement) {
    evenement.preventDefault();
    const t = trouverTache(enCours.id);
    const b = TDA.adaptation.trouverBlocage(enCours.blocage);
    if (!t || !b) return $('dialogue-adaptation').close();
    if (b.type === 'aide') {
      TDA.adaptation.mettreAvecAide(t, lireChamp('champ-adaptation-texte'));
      $('dialogue-adaptation').close();
      sauverEtAfficher();
      return afficherBandeau('Rangée dans l\'onglet 🤝 Ensemble.', 'Voir', () => TDA.ecranAgenda.changerOnglet('aide'));
    }
    const reponses = { texte: lireChamp('champ-adaptation-texte'), si: lireChamp('champ-adaptation-si'), alors: lireChamp('champ-adaptation-alors') };
    if (!TDA.adaptation.appliquer(t, b.id, reponses)) {
      const vide = $('champs-adaptation').querySelector('input:placeholder-shown') || $('champs-adaptation').querySelector('input');
      if (vide) vide.focus();               // une réponse manque : on reste sur la question
      return;
    }
    $('dialogue-adaptation').close();
    sauverEtAfficher();
    afficherBandeau('C\'est noté : un petit pas suffit. 🌱');
  }

  // « Elle n'est plus utile » : on la retire, avec « Annuler » au cas où.
  function supprimer(id) {
    const index = etat.taches.findIndex(t => t.id === id);
    if (index < 0) return;
    const [tache] = etat.taches.splice(index, 1);
    $('dialogue-adaptation').close();
    sauverEtAfficher();
    afficherBandeau('Tâche retirée. Lâcher prise, c\'est aussi s\'organiser. 🍃', 'Annuler', () => {
      etat.taches.splice(index, 0, tache);
      sauverEtAfficher();
    });
  }


  /* ------------------------------------------------------------------
     2. L'ONGLET 🤝 « ENSEMBLE »
     ------------------------------------------------------------------ */

  function htmlTacheAide(t) {
    const avec = t.aide.avec ? `avec ${proteger(t.aide.avec)}` : 'avec quelqu\'un';
    return `
      <li class="carte-aide">
        <div class="tache-titre">${proteger(t.titre)}</div>
        <div class="meta">
          <span>🤝 ${avec}</span>
          ${t.echeance ? `<span>📅 ${dateLisible(t.echeance)}</span>` : ''}
          ${t.plan ? `<span>💡 ${proteger(t.plan)}</span>` : ''}
        </div>
        <div class="boutons-aide">
          <button class="bouton-fait" data-aide="faire" data-id="${t.id}">✅ C'est fait</button>
          <button class="bouton-secondaire" data-aide="prevenir" data-id="${t.id}">📤 Prévenir</button>
          <button class="bouton-texte" data-aide="remettre" data-id="${t.id}">↩ Remettre dans mes tâches</button>
        </div>
      </li>`;
  }

  // Le texte qui rappelle quand sonne le rappel de la semaine.
  function texteRappelSemaine() {
    const r = TDA.adaptation.reglageRappel(etat.reglages);
    const heure = r.heure.replace(/:00$/, ' h').replace(':', ' h ');   // "10:00" → "10 h", "18:30" → "18 h 30"
    return r.actif
      ? `🔔 Rappel chaque ${NOMS_JOURS_LONGS[r.jour]} à ${heure} (⚙️ → 🔔 pour changer).`
      : '🔕 Rappel de la semaine coupé (⚙️ → 🔔 pour le remettre).';
  }

  // Redessine l'onglet (appelé par ecran-liste.js, afficher).
  function afficherOngletAide() {
    if (etat.onglet !== 'aide') return;       // inutile de dessiner un onglet caché
    const taches = etat.taches.filter(TDA.adaptation.estAvecAide);
    $('vue-aide').innerHTML = `
      <p class="info">Les tâches plus faciles à faire avec quelqu'un : un proche, un collègue, ou juste une présence à côté de toi. Elles ne t'attendent plus dans « Maintenant ».</p>
      ${taches.length
        ? `<ul class="liste liste-aide">${taches.map(htmlTacheAide).join('')}</ul><p class="aide">${texteRappelSemaine()}</p>`
        : '<div class="carte-vide"><strong>Rien ici pour l\'instant 🌿</strong>Quand une tâche bloque, « Pas maintenant » finira par te proposer de la faire avec quelqu\'un.</div>'}`;
  }

  async function surClicAide(evenement) {
    const bouton = evenement.target.closest('[data-aide]');
    if (!bouton) return;
    const t = trouverTache(bouton.dataset.id);
    if (!t) return;
    switch (bouton.dataset.aide) {
      case 'faire': TDA.ecranListe.faire(t.id); break;
      case 'remettre':
        TDA.adaptation.retirerAide(t);
        sauverEtAfficher();
        afficherBandeau('De retour dans tes tâches.');
        break;
      case 'prevenir':
        // Le menu « Partager » d'Android : la personne choisit à qui et comment.
        if (!(await TDA.natif.partagerTexte(TDA.adaptation.messageAide(t)))) {
          afficherBandeau('Le partage marche dans l\'appli Android.');
        }
        break;
    }
  }


  /* ------------------------------------------------------------------
     3. LE RÉGLAGE DU RAPPEL DE LA SEMAINE (⚙️ → 🔔)
     ------------------------------------------------------------------ */

  function afficherReglageAide() {
    const r = TDA.adaptation.reglageRappel(etat.reglages);
    $('choix-aide-rappel').checked = r.actif;
    $('choix-aide-jour').innerHTML = ORDRE_JOURS.map(j => `<option value="${j}">${NOMS_JOURS_LONGS[j]}</option>`).join('');
    $('choix-aide-jour').value = String(r.jour);
    $('choix-aide-heure').value = r.heure;
    $('choix-aide-jour').disabled = $('choix-aide-heure').disabled = !r.actif;
  }

  // Un changement → enregistré tout de suite, et le rappel reprogrammé.
  function changerReglageAide() {
    etat.reglages.aideRappelActif = $('choix-aide-rappel').checked;
    etat.reglages.aideRappelJour = Number($('choix-aide-jour').value);
    if ($('choix-aide-heure').value) etat.reglages.aideRappelHeure = $('choix-aide-heure').value;
    TDA.stockage.ecrireReglages(etat.reglages);
    TDA.natif.planifier(etat.taches);
    afficherReglageAide();
    TDA.ecranListe.afficher();
  }

  // Résumé pour la tuile 🔔 de ⚙️
  const resumeRappelAide = () => {
    const nombre = etat.taches.filter(TDA.adaptation.estAvecAide).length;
    return nombre ? ` · 🤝 ${pluriel(nombre, 'tâche')}` : '';
  };

  // Branche les boutons de cet écran (appelé une fois au démarrage par app.js).
  function brancher() {
    $('etape-blocages').addEventListener('click', choisirBlocage);
    $('formulaire-adaptation').addEventListener('submit', valider);
    $('bouton-retour-adaptation').addEventListener('click', () => montrerEtape(false));
    $('bouton-laisser-adaptation').addEventListener('click', () => $('dialogue-adaptation').close());
    $('vue-aide').addEventListener('click', surClicAide);
    ['choix-aide-rappel', 'choix-aide-jour', 'choix-aide-heure']
      .forEach(id => $(id).addEventListener('change', changerReglageAide));
  }

  return { afficherOngletAide, afficherReglageAide, brancher, proposerSiBesoin, resumeRappelAide };
})();
