/* =====================================================================
   agenda.js — L'ONGLET « AGENDA » (et ce que montre le widget)
   ---------------------------------------------------------------------
   1. elements() : range les tâches par JOUR (échéance, sinon rappel ;
      les tâches récurrentes apparaissent à chacune de leurs dates).
   2. html()     : fabrique l'écran de l'onglet (vue mois ou semaine,
      détail du jour choisi, et le suivi du cycle s'il est activé).
   3. pourWidget() : la liste « aujourd'hui et demain » du widget Android.

   Ce fichier ne range rien et n'écoute aucun clic : app.js s'en charge
   (les boutons portent un "data-action", comme dans la liste des tâches).
   ===================================================================== */

window.TDA = window.TDA || {};

TDA.agenda = (function () {

  const JOUR_MS = TDA.outils.JOUR_MS;
  const MAX_OCCURRENCES = 200; // dates d'une tâche récurrente montrées au plus sur la période affichée
  const NOMS_JOURS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
  const jourTexte = d => TDA.outils.texteDuJour(d);
  const proteger = TDA.outils.proteger;
  const heure = TDA.outils.heureFr;

  // Le tout dernier instant d'une période de "nbJours" jours (premier jour compris).
  function finDeLaPeriode(debut, nbJours) {
    const fin = new Date(debut);
    fin.setDate(fin.getDate() + nbJours - 1);
    fin.setHours(23, 59, 59, 999);
    return fin;
  }

  /* ---------- 1. Les tâches, jour par jour ----------
     Renvoie { 'AAAA-MM-JJ': [{ tache, quand (Date), type, fait }] }
     pour les jours de "debut" à "fin" (Date, inclus). */
  function elements(taches, debut, fin) {
    const parJour = {};
    const ajouter = (tache, quand, type, fait) => {
      if (quand < debut || quand > fin) return;
      const cle = jourTexte(quand);
      (parJour[cle] = parJour[cle] || []).push({ tache, quand, type, fait });
    };
    for (const t of taches) {
      const fait = Boolean(t.faiteLe);
      const reference = t.echeance || t.rappel;
      if (fait) {
        // Une tâche faite reste visible le jour prévu (ou le jour où elle a été faite).
        ajouter(t, new Date(reference || t.faiteLe), 'fait', true);
        continue;
      }
      if (!reference) continue;   // ni échéance ni rappel : pas de place dans l'agenda
      ajouter(t, new Date(reference), t.echeance ? 'echeance' : 'rappel', false);
      // Les dates suivantes d'une tâche récurrente (même écart rappel → échéance)
      if (t.recurrence && t.rappel) {
        const ecart = t.echeance ? new Date(t.echeance) - new Date(t.rappel) : 0;
        const depuis = new Date(t.rappel);
        const jours = Math.ceil((fin - depuis) / JOUR_MS) + 1;
        if (jours > 0) {
          TDA.recurrence.prochaines(t.recurrence, depuis, MAX_OCCURRENCES, jours)
            .forEach(d => ajouter(t, new Date(d.getTime() + ecart), 'recurrence', false));
        }
      }
    }
    for (const cle of Object.keys(parJour)) parJour[cle].sort((a, b) => a.quand - b.quand);
    return parJour;
  }

  /* ---------- 3. Le widget : les 3 prochains jours ----------
     [{ id, quand: millisecondes, icone: '📅' | '🔔' | '🔁', titre: '…' ou null }] : les tâches
     d'aujourd'hui (à venir) et des jours suivants (AGENDA.WIDGET_JOURS),
     au plus AGENDA.WIDGET_MAX_PAR_JOUR par jour. Les titres ne sont donnés
     QUE si la personne l'a choisi dans les réglages. Jamais rien du cycle,
     ni des tâches en pause ce jour-là (vacances.js). */
  function pourWidget(taches, afficherTitres, maintenant = new Date(), vacances = []) {
    const fin = finDeLaPeriode(maintenant, TDA.config.AGENDA.WIDGET_JOURS);
    const parJour = elements(taches, maintenant, fin);
    return Object.keys(parJour).sort()
      .flatMap(j => parJour[j].filter(e => !e.fait && !TDA.vacances.estEnPause(e.tache, vacances, e.quand)).slice(0, TDA.config.AGENDA.WIDGET_MAX_PAR_JOUR))
      .map(e => ({
        id: e.tache.id,     // pour retirer du widget une tâche cochée depuis la notification
        quand: e.quand.getTime(),
        icone: { echeance: '📅', rappel: '🔔', recurrence: '🔁' }[e.type] || '🔔',
        titre: afficherTitres ? e.tache.titre.slice(0, TDA.config.AGENDA.WIDGET_TITRE_MAX) : null
      }));
  }

  /* ---------- 3 bis. Le widget : la carte « 🎯 À faire » ----------
     Les premières tâches DANS L'ORDRE DE PRIORITÉ de l'appli ("triees" :
     déjà triées par priorite.js). [{ emoji: '①', nom: 'Urgent et important',
     titre: '…' ou null }]. Sans titre, le widget affiche le nom de la case. */
  function prioritesPourWidget(triees, afficherTitres) {
    return triees.slice(0, TDA.config.AGENDA.WIDGET_PRIORITES).map(t => {
      const Q = TDA.config.QUADRANTS[t.quadrant] || {};
      return { emoji: Q.emoji || '', nom: Q.nom || '', titre: afficherTitres ? t.titre.slice(0, TDA.config.AGENDA.WIDGET_TITRE_MAX) : null };
    });
  }

  /* ---------- 2. L'écran de l'onglet ---------- */

  // Le lundi de la semaine d'une date
  function lundi(date) {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return d;
  }

  // La pastille de phase d'un jour (ou '' sans suivi du cycle)
  function phase(cycle, jour) {
    if (!cycle) return null;
    return TDA.cycle.phaseDuJour(cycle, jour);
  }

  // Les vacances (vacances.js) : ce jour en fait-il partie ? Cette tâche
  // y est-elle en pause ? (vue.vacances absent = aucune période)
  const enVacances = (jour, vue) => TDA.vacances.periodesA(vue.vacances || [], TDA.outils.versDate(jour)).length > 0;
  const enPause = (e, vue) => !e.fait && TDA.vacances.estEnPause(e.tache, vue.vacances || [], e.quand);
  const htmlVacances = (jour, vue) => enVacances(jour, vue) ? '<p class="vacances-jour">🏖️ Vacances</p>' : '';

  // Le texte lu par un lecteur d'écran : "lundi 7 décembre, 2 tâches, vacances"
  function descriptionDuJour(date, points, vacances, P, p) {
    return date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
      + (points ? ', ' + points + ' tâche' + (points > 1 ? 's' : '') : '')
      + (vacances ? ', vacances' : '')
      + (P ? ', ' + P.nom + (p.estimee ? ' (estimation)' : '') : '');
  }

  function htmlCase(jour, date, parJour, cycle, vue) {
    const items = parJour[jour] || [];
    const p = phase(cycle, jour);
    const P = p ? TDA.config.CYCLE.PHASES[p.phase] : null;
    const classes = ['jour-agenda'];
    if (jour === vue.aujourdhui) classes.push('aujourdhui');
    if (jour === vue.jourChoisi) classes.push('choisi');
    if (vue.mois && date.getMonth() !== vue.mois.getMonth()) classes.push('hors-mois');
    if (p) classes.push(p.estimee ? 'phase-estimee' : 'phase-vue');
    const vacances = enVacances(jour, vue);
    if (vacances) classes.push('jour-vacances');
    const points = items.filter(e => !e.fait && !enPause(e, vue)).length;
    return `
      <button type="button" class="${classes.join(' ')}" data-action="agenda-jour" data-jour="${jour}"
              ${P ? `style="--c:${P.couleur}"` : ''}
              aria-label="${descriptionDuJour(date, points, vacances, P, p)}">
        <span class="numero">${date.getDate()}</span>
        <span class="points">${'•'.repeat(Math.min(points, 3))}${points > 3 ? '+' : ''}</span>
      </button>`;
  }

  function htmlElement(e, vue) {
    const t = e.tache;
    const pause = enPause(e, vue);
    const icone = { echeance: '📅', rappel: '🔔', recurrence: '🔁', fait: '✓' }[e.type];
    return `
      <li class="element-agenda ${e.fait ? 'faite' : ''}${pause ? 'en-pause' : ''}">
        <span class="heure">${heure(e.quand)}</span>
        <span class="icone" aria-hidden="true">${pause ? '⏸' : icone}</span>
        <span class="titre">${proteger(t.titre)}${pause ? ' <span class="aide">(en pause)</span>' : ''}</span>
        ${e.fait ? '' : `<button type="button" class="bouton-texte" data-action="modifier" data-id="${t.id}" aria-label="Modifier">✎</button>`}
      </li>`;
  }

  function htmlPhase(cycle, jour) {
    const p = phase(cycle, jour);
    if (!p) return '';
    const P = TDA.config.CYCLE.PHASES[p.phase];
    return `<p class="phase-jour" style="--c:${P.couleur}">${P.emoji} ${P.nom} · jour ${p.jour}${p.estimee ? ' · <em>estimation</em>' : ''}</p>`;
  }

  function dateLongue(jour) {
    const t = TDA.outils.versDate(jour).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
    return t.charAt(0).toUpperCase() + t.slice(1);
  }

  // Le petit bloc « Ton cycle » (si l'option est activée)
  function htmlCycle(cycle, aujourdhui) {
    const r = TDA.cycle.resume(cycle, aujourdhui);
    if (!r) return '';
    const P = TDA.config.CYCLE.PHASES;
    const a = r.actuelle;
    const ligneActuelle = a
      ? `${P[a.phase].emoji} ${P[a.phase].nom} · jour ${a.jour}${a.estimee ? ' (estimation)' : ''}`
      : '—';
    const prochaine = r.prochainesRegles
      ? TDA.outils.versDate(r.prochainesRegles).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })
      : '—';
    return `
      <section class="carte-cycle" aria-labelledby="titre-cycle">
        <h3 id="titre-cycle">Ton cycle</h3>
        <p><strong>Aujourd'hui :</strong> ${ligneActuelle}</p>
        ${r.reglesEnCours ? '' : `<p><strong>Prochaines règles (estimation) :</strong> ${prochaine}</p>`}
        <p class="aide">Cycle moyen : ${r.dureeCycle} jours · règles : ${r.dureeRegles} jours.</p>
        <div class="raccourcis">
          ${r.reglesEnCours
            ? '<button type="button" class="bouton-secondaire" data-action="cycle-fin">Mes règles sont finies</button>'
            : '<button type="button" class="bouton-secondaire" data-action="cycle-debut">Mes règles ont commencé aujourd\'hui</button>'}
          <button type="button" class="bouton-secondaire" data-action="cycle-dates">🗓 Mes dates</button>
        </div>
        <ul class="legende-phases">
          ${TDA.cycle.ORDRE.map(id => `<li style="--c:${P[id].couleur}"><span class="pastille-phase"></span>${P[id].emoji} ${P[id].nom}</li>`).join('')}
          <li class="legende-estimee"><span class="pastille-phase"></span>Contour pointillé = estimation</li>
        </ul>
        <p class="aide">Une estimation seulement : ni contraception, ni suivi de fertilité.</p>
      </section>`;
  }

  /* vue = { mode: 'mois' | 'semaine', jourChoisi: 'AAAA-MM-JJ', aujourdhui: 'AAAA-MM-JJ',
     vacances: les périodes (vacances.js) } */
  // La période affichée : la semaine du jour choisi (lundi → dimanche), ou
  // la grille du mois (du lundi avant le 1er au dimanche après le dernier jour).
  // Renvoie { debut, nbJours, titre, mois } (mois : le 1er du mois, vue mois seulement).
  function periode(vue) {
    const choisi = TDA.outils.versDate(vue.jourChoisi);
    if (vue.mode === 'semaine') {
      const debut = lundi(choisi);
      const finSemaine = new Date(debut.getTime() + 6 * JOUR_MS);
      const titre = 'Semaine du ' + debut.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
        + ' au ' + finSemaine.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
      return { debut, nbJours: 7, titre };
    }
    const premierDuMois = new Date(choisi.getFullYear(), choisi.getMonth(), 1);
    const debut = lundi(premierDuMois);
    const dernierDuMois = new Date(choisi.getFullYear(), choisi.getMonth() + 1, 0);
    const finGrille = new Date(lundi(dernierDuMois).getTime() + 6 * JOUR_MS);
    const nbJours = Math.round((finGrille - debut) / JOUR_MS) + 1;
    const titre = premierDuMois.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
    return { debut, nbJours, titre, mois: premierDuMois };
  }

  // Les jours de la période affichée : [{ jour: 'AAAA-MM-JJ', date }].
  function joursDeLaPeriode(debut, nbJours) {
    const jours = [];
    for (let i = 0; i < nbJours; i++) {
      const d = new Date(debut);
      d.setDate(d.getDate() + i);
      jours.push({ jour: jourTexte(d), date: d });
    }
    return jours;
  }

  // Vue SEMAINE : une ligne par jour, avec ses tâches.
  // (Les espaces dans les gabarits `…` sont gardés tels quels : l'instantané
  // des tests compare le HTML au caractère près.)
  function htmlSemaine(jours, parJour, cycle, vue) {
    return `<ol class="semaine-agenda">${jours.map(({ jour }) => {
      const items = parJour[jour] || [];
      const p = phase(cycle, jour);
      const P = p ? TDA.config.CYCLE.PHASES[p.phase] : null;
      return `
          <li class="jour-semaine ${jour === vue.aujourdhui ? 'aujourdhui' : ''}">
            <button type="button" class="entete-jour ${p ? (p.estimee ? 'phase-estimee' : 'phase-vue') : ''}"
                    ${P ? `style="--c:${P.couleur}"` : ''} data-action="agenda-jour" data-jour="${jour}">
              ${dateLongue(jour)} ${P ? `<span title="${P.nom}${p.estimee ? ' (estimation)' : ''}">${P.emoji}</span>` : ''}
            </button>
            ${htmlVacances(jour, vue)}${items.length ? `<ul class="liste-agenda">${items.map(e => htmlElement(e, vue)).join('')}</ul>` : '<p class="aide">Rien de prévu.</p>'}
          </li>`;
    }).join('')}</ol>`;
  }

  // Vue MOIS : la grille des jours, puis le détail du jour choisi.
  function htmlMois(jours, parJour, cycle, vue) {
    const items = parJour[vue.jourChoisi] || [];
    return `
        <div class="grille-agenda" role="grid">
          ${NOMS_JOURS.map(n => `<span class="nom-jour" aria-hidden="true">${n}</span>`).join('')}
          ${jours.map(({ jour, date }) => htmlCase(jour, date, parJour, cycle, vue)).join('')}
        </div>
        <section class="detail-jour" aria-live="polite">
          <h3>${dateLongue(vue.jourChoisi)}</h3>
          ${htmlPhase(cycle, vue.jourChoisi)}
          ${htmlVacances(vue.jourChoisi, vue)}${items.length ? `<ul class="liste-agenda">${items.map(e => htmlElement(e, vue)).join('')}</ul>`
                         : '<p class="aide">Rien de prévu ce jour-là. Seules les tâches avec une échéance ou un rappel apparaissent dans l\'agenda.</p>'}
        </section>`;
  }

  // L'écran complet de l'onglet Agenda (barre, choix de la vue, corps, cycle).
  function html(taches, cycle, vue) {
    const { debut, nbJours, titre, mois } = periode(vue);
    if (mois) vue = Object.assign({}, vue, { mois });
    const fin = finDeLaPeriode(debut, nbJours);
    const parJour = elements(taches, debut, fin);

    const jours = joursDeLaPeriode(debut, nbJours);
    const corps = vue.mode === 'semaine'
      ? htmlSemaine(jours, parJour, cycle, vue)
      : htmlMois(jours, parJour, cycle, vue);

    return `
      <div class="barre-agenda">
        <button type="button" class="bouton-icone" data-action="agenda-precedent" aria-label="Précédent">‹</button>
        <h2 class="titre-agenda">${titre}</h2>
        <button type="button" class="bouton-icone" data-action="agenda-suivant" aria-label="Suivant">›</button>
      </div>
      <div class="choix-vue">
        <button type="button" class="${vue.mode === 'mois' ? 'actif' : ''}" data-action="agenda-vue" data-vue="mois" aria-pressed="${vue.mode === 'mois'}">Mois</button>
        <button type="button" class="${vue.mode === 'semaine' ? 'actif' : ''}" data-action="agenda-vue" data-vue="semaine" aria-pressed="${vue.mode === 'semaine'}">Semaine</button>
        <button type="button" data-action="agenda-aujourdhui">Aujourd'hui</button>
      </div>
      ${corps}
      ${cycle ? htmlCycle(cycle, vue.aujourdhui) : ''}`;
  }

  return { elements, pourWidget, prioritesPourWidget, html };
})();
