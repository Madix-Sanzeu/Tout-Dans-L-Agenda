/* =====================================================================
   ecran-vacances.js — LES VACANCES 🏖️ (ÉCRAN)
   ---------------------------------------------------------------------
   - la page ⚙️ → « 🏖️ Vacances » : ajouter, modifier, supprimer une
     période, « Terminer maintenant » ;
   - en haut de l'onglet Tâches, UNE carte au plus : « à voir avant de
     partir » (quelques jours avant), « en vacances jusqu'au… » (pendant),
     « Bon retour » (juste après) ;
   - les fenêtres « À voir avant de partir » et « On reprend en douceur » ;
   - la zone repliable « En pause » (ses lignes : ecran-liste.js) et le
     petit message quand une tâche ajoutée est en pause.
   Les calculs sont dans vacances.js ; ici, l'écran et les clics.
   ===================================================================== */

window.TDA = window.TDA || {};

TDA.ecranVacances = (function () {

  // Le socle commun (état, raccourcis, petits outils d'affichage) : voir ecran-commun.js
  const { $, JOUR_MS, afficherBandeau, aujourdhuiTexte, dateLisible, demanderConfirmation, etat, nouvelId, pluriel, proteger, sauverEtAfficher, trouverTache } = TDA.ecran;
  const { versDate, texteDuJour } = TDA.outils;

  let periodeEnEdition = null;   // l'id de la période ouverte dans le formulaire (null = nouvelle)
  let periodeDepart = null;      // la période de la fenêtre « À voir avant de partir »
  let reprises = [];             // les tâches de la fenêtre « On reprend en douceur »

  /* ---------- Petits outils ---------- */

  // 'AAAA-MM-JJ' → "dim. 3 janv."
  const jourLisible = jour => versDate(jour).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
  const nombreDeJours = p => Math.round((versDate(p.fin) - versDate(p.debut)) / JOUR_MS) + 1;
  const trouverPeriode = id => etat.vacances.find(p => p.id === id);
  const estEnCours = p => p.debut <= aujourdhuiTexte() && aujourdhuiTexte() <= p.fin;
  // Les périodes en cours ou à venir, la plus proche d'abord.
  const periodesUtiles = () => etat.vacances.filter(p => p.fin >= aujourdhuiTexte()).sort((a, b) => a.debut.localeCompare(b.debut));

  // Les tâches en pause en ce moment (celles de l'onglet 🤝 y restent).
  function tachesEnPause(maintenant = new Date()) {
    return etat.taches.filter(t => !t.faiteLe && !t.aide && TDA.vacances.estEnPause(t, etat.vacances, maintenant));
  }

  // Après CHAQUE changement : on range les périodes AVANT de reprogrammer
  // les rappels (natif.js les relit dans le stockage), puis on redessine.
  function enregistrerVacances() {
    TDA.stockage.ecrireVacances(etat.vacances);
    sauverEtAfficher();
    afficherPage();
  }

  /* ---------- La page ⚙️ → « 🏖️ Vacances » ---------- */

  function afficherPage() {
    const periodes = periodesUtiles();
    $('liste-vacances').innerHTML = periodes.length ? periodes.map(htmlPeriode).join('') : '<li class="info">Aucune période prévue.</li>';
  }

  function htmlPeriode(p) {
    const coupes = (p.momentsEnPause || []).map(id => etat.moments.find(m => m.id === id)).filter(Boolean);
    const bouton = (action, texte, classe = 'bouton-secondaire') =>
      `<button type="button" class="${classe}" data-vacances="${action}" data-id="${p.id}">${texte}</button>`;
    return `
      <li class="carte-periode">
        <strong>🏖️ ${proteger(p.nom || 'Vacances')}</strong>${estEnCours(p) ? ' <span class="compteur">en cours</span>' : ''}
        <p>Du ${jourLisible(p.debut)} au ${jourLisible(p.fin)} inclus (${pluriel(nombreDeJours(p), 'jour')})</p>
        <p class="aide">${coupes.length ? 'En pause : ' + coupes.map(m => m.emoji + ' ' + proteger(m.nom)).join(', ') : 'Aucun moment de vie coupé'}</p>
        <div class="boutons-aide">
          ${bouton('depart', '🧳 À voir')}
          ${bouton('modifier', '✎ Modifier')}
          ${estEnCours(p) ? bouton('terminer', '🏁 Terminer maintenant') : ''}
          ${bouton('supprimer', 'Supprimer', 'bouton-danger')}
        </div>
      </li>`;
  }

  // Le résumé de la tuile ⚙️
  function resume() {
    const p = periodesUtiles()[0];
    if (!p) return 'Garder l\'essentiel, mettre le reste en pause';
    return estEnCours(p) ? `En cours, jusqu'au ${jourLisible(p.fin)}` : `Du ${jourLisible(p.debut)} au ${jourLisible(p.fin)}`;
  }

  function surClicPage(evenement) {
    const bouton = evenement.target.closest('[data-vacances]');
    if (!bouton) return;
    const p = trouverPeriode(bouton.dataset.id);
    switch (bouton.dataset.vacances) {
      case 'modifier':  ouvrirFormulaire(p); break;
      case 'depart':    ouvrirDepart(p, true); break;
      case 'terminer':  terminer(p); break;
      case 'supprimer': supprimer(p); break;
    }
  }

  // « Terminer maintenant » : le dernier jour devient hier. Commencée
  // aujourd'hui, la période n'a plus aucun jour : on l'enlève.
  async function terminer(p) {
    if (!(await demanderConfirmation('Terminer les vacances ?', 'Toutes tes tâches reviennent tout de suite.', 'Terminer'))) return;
    const hier = versDate(aujourdhuiTexte());
    hier.setDate(hier.getDate() - 1);
    if (p.debut > texteDuJour(hier)) etat.vacances = etat.vacances.filter(x => x.id !== p.id);
    else p.fin = texteDuJour(hier);
    enregistrerVacances();
    afficherBandeau('Vacances terminées. Tes tâches sont revenues.');
  }

  async function supprimer(p) {
    const suite = estEnCours(p) ? 'Toutes tes tâches reviennent tout de suite.' : 'Tes tâches ne changent pas.';
    if (!(await demanderConfirmation('Supprimer cette période ?', suite, 'Supprimer'))) return;
    etat.vacances = etat.vacances.filter(x => x.id !== p.id);
    enregistrerVacances();
  }

  /* ---------- Le formulaire d'une période ---------- */

  function ouvrirFormulaire(p = null) {
    periodeEnEdition = p ? p.id : null;
    $('titre-vacances').textContent = p ? 'Modifier les vacances' : 'Nouvelles vacances';
    $('champ-vacances-nom').value = p ? p.nom : '';
    $('champ-vacances-debut').value = p ? p.debut : '';
    $('champ-vacances-fin').value = p ? p.fin : '';
    $('erreur-vacances').hidden = true;
    const coupes = p ? p.momentsEnPause || [] : TDA.config.VACANCES.MOMENTS_COUPES_PAR_DEFAUT;
    $('choix-vacances-moments').innerHTML = etat.moments.map(m =>
      `<label><input type="checkbox" value="${proteger(m.id)}" ${coupes.includes(m.id) ? 'checked' : ''}>${proteger(m.emoji)} ${proteger(m.nom)}</label>`).join('');
    $('champ-vacances-moments').hidden = !etat.moments.length;
    $('dialogue-vacances').showModal();
  }

  // Ce qui ne va pas dans les dates (ou null).
  function erreurDates(debut, fin) {
    if (!debut || !fin) return 'Choisis le premier et le dernier jour.';
    if (fin < debut) return 'Le dernier jour est avant le premier.';
    if (fin < aujourdhuiTexte()) return 'Ces dates sont déjà passées.';
    return null;
  }

  function enregistrerFormulaire(evenement) {
    evenement.preventDefault();
    const debut = $('champ-vacances-debut').value, fin = $('champ-vacances-fin').value;
    const erreur = erreurDates(debut, fin);
    $('erreur-vacances').hidden = !erreur;
    $('erreur-vacances').textContent = erreur || '';
    if (erreur) return;
    const donnees = {
      nom: $('champ-vacances-nom').value.trim(), debut, fin,
      momentsEnPause: [...$('choix-vacances-moments').querySelectorAll('input:checked')].map(i => i.value)
    };
    let p = trouverPeriode(periodeEnEdition);
    if (p) Object.assign(p, donnees);
    else { p = { id: 'v-' + nouvelId(), ...donnees }; etat.vacances.push(p); }
    p.departVus = [];     // nouvelles dates : tout est à revoir
    garderAnciensMedicaments(p);
    $('dialogue-vacances').close();
    enregistrerVacances();
    ouvrirDepart(p);
  }

  /* ---------- Le départ : « À voir avant de partir » ---------- */

  const aVoir = p => TDA.vacances.aVoirAvant(etat.taches, p, etat.vacances, etat.moments, new Date());

  // Un ancien médicament sans marque est gardé TOUT DE SUITE : si la fenêtre
  // est fermée avec « Plus tard », il continue quand même de sonner.
  function garderAnciensMedicaments(p) {
    aVoir(p).filter(e => TDA.vacances.ressembleAUnMedicament(e.tache))
      .forEach(e => { e.tache.gardeeEnVacances = true; });
  }

  // Pourquoi cette tâche est dans la liste (une ligne courte)
  function texteMotif({ tache, motif, quand }) {
    switch (motif) {
      case 'recurrente':   return '🔁 ' + TDA.recurrence.libelle(tache.recurrence);
      case 'echeance':     return `📅 ${dateLisible(quand)}, pendant tes vacances`;
      case 'apres-retour': return `📅 ${dateLisible(quand)}, juste après ton retour`;
      case 'rappel':       return `🔔 son rappel ne sonnerait pas (${dateLisible(quand)})`;
      default:             return '🔥 marquée Urgent';
    }
  }

  // "direDuRien" : ouverte à la main, la fenêtre répond même s'il n'y a rien.
  function ouvrirDepart(p, direDuRien = false) {
    const liste = aVoir(p);
    if (!liste.length) {
      if (direDuRien) afficherBandeau('Rien à voir : tu peux partir tranquille 🌿');
      return;
    }
    periodeDepart = p;
    $('liste-depart').innerHTML = liste.map(e => `
      <li><label class="ligne-depart">
        <input type="checkbox" value="${e.tache.id}" ${e.tache.gardeeEnVacances ? 'checked' : ''}>
        <span><strong>${proteger(e.tache.titre)}</strong><span class="aide">${proteger(texteMotif(e))}</span></span>
      </label></li>`).join('');
    $('info-depart-medicament').hidden = !liste.some(e => e.tache.recurrence);
    $('dialogue-depart').showModal();
    $('dialogue-depart').scrollTop = 0;
  }

  // Une case cochée = gardée (affichée et rappelée) pendant les vacances.
  function validerDepart(evenement) {
    evenement.preventDefault();
    const cases = [...$('liste-depart').querySelectorAll('input')];
    for (const c of cases) {
      const t = trouverTache(c.value);
      if (t) t.gardeeEnVacances = c.checked;
    }
    periodeDepart.departVus = cases.map(c => c.value);
    $('dialogue-depart').close();
    enregistrerVacances();
    const gardees = cases.filter(c => c.checked).length;
    afficherBandeau(gardees ? `C'est noté : ${pluriel(gardees, 'tâche')} en plus pendant tes vacances.` : 'C\'est noté. Tout le reste sera en pause.');
  }

  /* ---------- Le retour : « On reprend en douceur » ---------- */

  function calculerReprises(p) {
    const maintenant = new Date();
    return TDA.vacances.proposerJours(TDA.vacances.aReprendre(etat.taches, p, etat.vacances, maintenant), etat.moments, etat.vacances, maintenant);
  }

  // "aujourd'hui", "demain", puis "mer. 6 janv."
  function nomDuJour(jour) {
    const ecart = Math.round((versDate(jour) - versDate(aujourdhuiTexte())) / JOUR_MS);
    return ecart === 0 ? 'Aujourd\'hui' : ecart === 1 ? 'Demain' : jourLisible(jour);
  }

  function ouvrirRetour() {
    const p = TDA.vacances.periodeDeRetour(etat.vacances, new Date());
    if (!p) return;
    reprises = calculerReprises(p);
    $('liste-retour').innerHTML = reprises.map((r, i) => `
      <li class="ligne-retour">
        <label for="retour-${i}"><strong>${proteger(r.tache.titre)}</strong>
          <span class="aide">${r.champ === 'echeance' ? '📅 c\'était prévu' : '🔔 rappel prévu'} ${dateLisible(r.date.toISOString())}</span></label>
        <select id="retour-${i}" data-index="${i}">
          ${r.jours.map(j => `<option value="${j}" ${j === r.jour ? 'selected' : ''}>${nomDuJour(j)}</option>`).join('')}
          <option value="">Laisser comme ça</option>
        </select>
      </li>`).join('');
    $('dialogue-retour').showModal();
    $('dialogue-retour').scrollTop = 0;
  }

  function validerRetour(evenement) {
    evenement.preventDefault();
    const p = TDA.vacances.periodeDeRetour(etat.vacances, new Date());
    let nombre = 0;
    for (const choix of $('liste-retour').querySelectorAll('select')) {
      const r = reprises[Number(choix.dataset.index)];
      if (!choix.value || !etat.taches.includes(r.tache)) continue;
      TDA.vacances.deplacer(r, choix.value, new Date());
      nombre++;
    }
    if (p) p.retourVu = true;
    $('dialogue-retour').close();
    enregistrerVacances();
    afficherBandeau(nombre ? `${pluriel(nombre, 'tâche')} replacée${nombre > 1 ? 's' : ''}. Un pas à la fois 🌿` : 'D\'accord, rien ne change.');
  }

  /* ---------- La carte en haut de l'onglet Tâches ---------- */

  function htmlCarte(titre, texte, action, bouton) {
    return `
      <article class="carte-question carte-vacances" style="--c:${TDA.config.VACANCES.COULEUR}">
        <h2>${titre}</h2>
        <p>${texte}</p>
        <div class="raccourcis"><button type="button" class="bouton-secondaire" data-vacances="${action}">${bouton}</button></div>
      </article>`;
  }

  function htmlCartePendant(p) {
    const nombre = tachesEnPause().length;
    const pause = nombre ? ` ${pluriel(nombre, 'tâche')} en pause : rien n'est perdu.` : '';
    return htmlCarte(`🏖️ En vacances jusqu'au ${jourLisible(p.fin)}`, `Seul l'essentiel reste affiché.${pause}`, 'gerer', 'Gérer');
  }

  // Le prochain départ, s'il est proche et qu'il reste des tâches jamais montrées.
  function departAPreparer() {
    const limite = versDate(aujourdhuiTexte());
    limite.setDate(limite.getDate() + TDA.config.VACANCES.DEPART_PROPOSE_JOURS);
    return periodesUtiles().filter(p => p.debut <= texteDuJour(limite))
      .map(p => ({ p, nombre: aVoir(p).filter(e => !e.tache.gardeeEnVacances && !(p.departVus || []).includes(e.tache.id)).length }))
      .find(d => d.nombre);
  }

  function htmlZone() {
    const enCours = TDA.vacances.periodesA(etat.vacances, new Date()).sort((a, b) => b.fin.localeCompare(a.fin))[0];
    if (enCours) return htmlCartePendant(enCours);
    const retour = TDA.vacances.periodeDeRetour(etat.vacances, new Date());
    const nombre = retour ? calculerReprises(retour).length : 0;
    if (nombre) {
      return htmlCarte('🌿 Bon retour !', `${pluriel(nombre, 'tâche')} ${nombre > 1 ? 'ont' : 'a'} attendu pendant tes vacances. On ${nombre > 1 ? 'les' : 'la'} replace tranquillement ?`,
        'retour', 'Voir ce qu\'on te propose');
    }
    const depart = departAPreparer();
    if (!depart) return '';
    return htmlCarte(`🧳 Vacances : ${nomDuJour(depart.p.debut).toLowerCase()}`,
      `${pluriel(depart.nombre, 'tâche')} à regarder avant de partir.`, 'avant', 'Voir');
  }

  // Redessinée par afficher() (ecran-liste.js), comme tout l'onglet.
  function afficherZone() {
    $('zone-vacances').innerHTML = htmlZone();
  }

  function surClicZone(evenement) {
    const bouton = evenement.target.closest('[data-vacances]');
    if (!bouton) return;
    switch (bouton.dataset.vacances) {
      case 'gerer':  TDA.ecranReglages.ouvrirSurPage('vacances'); break;
      case 'retour': ouvrirRetour(); break;
      case 'avant': { const d = departAPreparer(); if (d) ouvrirDepart(d.p); break; }
    }
  }

  /* ---------- Garder une tâche ---------- */

  function garder(taches) {
    taches.forEach(t => { t.gardeeEnVacances = true; });
    sauverEtAfficher();
  }

  // Une tâche ajoutée (ou modifiée) pendant les vacances peut disparaître
  // aussitôt dans « En pause » : on le dit. Renvoie true si on a prévenu.
  function prevenirSiEnPause(taches) {
    const pause = taches.filter(t => TDA.vacances.estEnPause(t, etat.vacances, new Date()));
    if (!pause.length) return false;
    afficherBandeau(pause.length > 1 ? 'Ajoutées, en pause jusqu\'à ton retour 🏖️' : 'Notée, en pause jusqu\'à ton retour 🏖️',
      pause.length > 1 ? 'Les garder' : 'La garder', () => garder(pause));
    return true;
  }

  /* ---------- La case du formulaire d'une tâche ---------- */

  // Montrée seulement si elle sert : une période existe, ou la case est déjà
  // cochée. Un médicament marqué n'a pas de case : il n'est jamais en pause.
  function remplirCaseGarder(t) {
    const medicament = Boolean(t && t.medicament);
    $('champ-garder-vacances').checked = Boolean(t && t.gardeeEnVacances);
    $('ligne-garder-vacances').hidden = medicament;
    $('info-garder-medicament').hidden = !medicament;
    $('bloc-garder-vacances').hidden = !periodesUtiles().length && !(t && t.gardeeEnVacances);
  }

  // Branche les boutons de cet écran (appelé une fois au démarrage par app.js).
  function brancher() {
    TDA.ecranReglages.ajouterPage('vacances', afficherPage);
    $('liste-vacances').addEventListener('click', surClicPage);
    $('bouton-nouvelles-vacances').addEventListener('click', () => ouvrirFormulaire());
    $('formulaire-vacances').addEventListener('submit', enregistrerFormulaire);
    $('bouton-annuler-vacances').addEventListener('click', () => $('dialogue-vacances').close());
    $('formulaire-depart').addEventListener('submit', validerDepart);
    $('bouton-annuler-depart').addEventListener('click', () => $('dialogue-depart').close());
    $('formulaire-retour').addEventListener('submit', validerRetour);
    $('bouton-annuler-retour').addEventListener('click', () => $('dialogue-retour').close());
    $('zone-vacances').addEventListener('click', surClicZone);
  }

  return { afficherZone, brancher, garder, prevenirSiEnPause, remplirCaseGarder, resume, tachesEnPause };
})();
