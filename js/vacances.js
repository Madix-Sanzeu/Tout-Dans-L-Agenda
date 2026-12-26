/* =====================================================================
   vacances.js — LES PÉRIODES DE VACANCES (calculs)
   ---------------------------------------------------------------------
   Pendant une période de vacances, on ne garde que l'essentiel : les
   autres tâches sont « EN PAUSE ». Elles ne sont ni supprimées ni
   modifiées : elles ne s'affichent pas, ne sonnent pas, et reviennent
   toutes seules après la période.

   Une période (rangée par stockage.js, clé tda.vacances) :
     { id, nom: 'Noël',                          // nom facultatif
       debut: '2026-12-24', fin: '2027-01-03',   // jours INCLUS tous les deux
       momentsEnPause: ['travail'] }             // moments de vie coupés

   Une tâche est GARDÉE pendant une période, dans cet ordre :
     1. un médicament (champ "medicament") : TOUJOURS, quoi qu'il arrive ;
     2. la case « Garder pendant les vacances » (champ "gardeeEnVacances") ;
     3. une tâche commencée (▶️) depuis le début des vacances ;
     4. sinon : ⭐ Important, et pas d'un moment de vie mis en pause.
   Une tâche seulement 🔥 Urgent, ou à l'échéance proche, est donc en pause
   (choix validés par Max le 26/12).

   Le départ et le retour (écran : ecran-vacances.js) :
     - aVoirAvant() : ce qui se tairait pendant la période, à regarder avant ;
     - aReprendre(), proposerJours(), deplacer() : la reprise en douceur.
   Une période garde aussi { departVus: [ids], retourVu: true } : ce que la
   personne a déjà regardé, pour ne pas le lui reproposer.

   Ce fichier ne touche ni à l'écran ni au stockage (testable seul).
   ===================================================================== */

window.TDA = window.TDA || {};

TDA.vacances = (function () {

  const { JOUR_MS, texteDuJour } = TDA.outils;

  // 'AAAA-MM-JJ' → ce jour (+ "decalage" jours) à 0 h, heure locale.
  function minuit(jour, decalage = 0) {
    const [a, m, j] = jour.split('-').map(Number);
    return new Date(a, m - 1, j + decalage);
  }

  // Les périodes en cours à une date (souvent 0 ou 1 ; deux peuvent se
  // chevaucher). Les jours « AAAA-MM-JJ » se comparent comme du texte.
  function periodesA(vacances, date) {
    const jour = texteDuJour(date);
    return vacances.filter(p => p.debut <= jour && jour <= p.fin);
  }

  // La tâche reste-t-elle active pendant cette période ? (voir en haut)
  function estGardee(tache, periode) {
    if (tache.medicament || tache.gardeeEnVacances) return true;
    if (tache.commenceeLe && texteDuJour(tache.commenceeLe) >= periode.debut) return true;
    if ((periode.momentsEnPause || []).includes(tache.moment)) return false;
    return tache.etiquettes.includes('important');
  }

  // LA question posée partout (liste, notification, widget, rappels) :
  // la tâche est-elle en pause à cette date ?
  function estEnPause(tache, vacances, date) {
    return periodesA(vacances, date).some(p => !estGardee(tache, p));
  }

  // Les instants où une période commence ou se termine (en ms) : le premier
  // jour à 0 h, et le lendemain du dernier jour à 0 h.
  function bornes(vacances) {
    return vacances.filter(p => p.debut <= p.fin)
      .flatMap(p => [minuit(p.debut).getTime(), minuit(p.fin, 1).getTime()]);
  }

  // Une tâche RÉCURRENTE dont la date est tombée pendant sa pause : faut-il
  // passer directement à la "prochaine" date ? Oui si elle revient vite
  // (poubelles, plantes…) : pas de retard à rattraper au retour. Non si elle
  // est rare (chaque mois, chaque année) : on la perdrait, donc elle attend
  // le retour dans la liste.
  function sauterDate(tache, prochaine, vacances) {
    const date = new Date(tache.rappel);
    return estEnPause(tache, vacances, date) &&
           prochaine - date <= TDA.config.VACANCES.SAUTER_SI_REVIENT_SOUS_JOURS * JOUR_MS;
  }

  // Les moments de vie coupés à une date, ex. ['travail'].
  function momentsCoupes(vacances, date) {
    return periodesA(vacances, date).flatMap(p => p.momentsEnPause || []);
  }

  /* ---------- LE DÉPART : « À voir avant de partir » ---------- */

  // La tâche serait-elle en pause pendant la période SANS la case « Garder » ?
  // (une tâche déjà gardée par la case reste proposée : on peut la décocher)
  const seraitEnPause = (t, periode) => !estGardee({ ...t, gardeeEnVacances: false }, periode);

  // La première date d'une récurrente pendant la période (ou null).
  function dateRecurrentePendant(t, periode) {
    const debut = minuit(periode.debut), fin = minuit(periode.fin, 1);
    const rappel = new Date(t.rappel);
    const date = rappel >= debut ? rappel : TDA.recurrence.suivante(t.recurrence, new Date(debut - 1));
    return date && date < fin ? date : null;
  }

  // Le premier rappel que la période ferait taire (ou null). On compare les
  // rappels avec et sans elle : on trouve ainsi AUSSI ceux du samedi avant le
  // départ, décalés au lundi (tâche « Travail »), donc tombés dedans.
  function rappelMuet(t, periode, vacances, moments, maintenant) {
    const tache = { ...t, gardeeEnVacances: false };
    const autres = vacances.filter(p => p.id !== periode.id);
    const quand = v => TDA.rappels.aVenir([tache], moments, maintenant, v).map(r => r.quand);
    const avec = new Set(quand([...autres, periode]));
    const muets = quand(autres).filter(q => !avec.has(q)).sort();
    return muets.length ? new Date(muets[0]) : null;
  }

  // Pourquoi montrer cette tâche avant le départ ? { motif, quand } ou null.
  function motifDepart(t, periode, vacances, moments, maintenant) {
    if (t.recurrence && t.rappel) {
      const date = dateRecurrentePendant(t, periode);
      if (date) return { motif: 'recurrente', quand: date };
    }
    if (t.echeance) {
      const echeance = new Date(t.echeance), retour = minuit(periode.fin, 1);
      if (echeance >= minuit(periode.debut) && echeance < retour) return { motif: 'echeance', quand: echeance };
      // À rendre juste après le retour : elle serait urgente dès le premier jour.
      const urgente = echeance - retour < TDA.config.REGLES.urgentSiEcheanceSousJours * JOUR_MS;
      if (echeance >= retour && urgente) return { motif: 'apres-retour', quand: echeance };
    }
    const muet = rappelMuet(t, periode, vacances, moments, maintenant);
    if (muet) return { motif: 'rappel', quand: muet };
    return t.etiquettes.includes('urgent') ? { motif: 'urgente', quand: null } : null;
  }

  // Les tâches à regarder avant une période : [{ tache, motif, quand }],
  // par date. Une tâche déjà commencée ou un médicament marqué n'y sont pas.
  function aVoirAvant(taches, periode, vacances, moments, maintenant) {
    return taches.filter(t => !t.faiteLe && seraitEnPause(t, periode))
      .map(t => ({ tache: t, ...motifDepart(t, periode, vacances, moments, maintenant) }))
      .filter(e => e.motif)
      .sort((a, b) => (a.quand || Infinity) - (b.quand || Infinity));
  }

  // Un médicament créé avant tda-v56 n'a pas la marque « medicament », mais
  // l'assistant l'a toujours nommé « Prendre … ». On ne décide pas à la place
  // de la personne : l'écran coche « Garder » d'avance, et elle peut décocher.
  function ressembleAUnMedicament(t) {
    return Boolean(t.recurrence) && /^prendre\s/i.test(t.titre);
  }

  /* ---------- LE RETOUR : la reprise en douceur ---------- */

  // La période finie depuis peu, pas encore traitée (ou null). Rien tant
  // qu'une autre période est en cours.
  function periodeDeRetour(vacances, maintenant) {
    if (periodesA(vacances, maintenant).length) return null;
    const aujourdhui = texteDuJour(maintenant);
    const limite = new Date(maintenant.getTime() - TDA.config.VACANCES.RETOUR_PROPOSE_JOURS * JOUR_MS);
    return vacances.filter(p => p.fin < aujourdhui && p.fin >= texteDuJour(limite) && !p.retourVu)
      .sort((a, b) => b.fin.localeCompare(a.fin))[0] || null;
  }

  // Les tâches dont l'échéance (ou le rappel) est passée PENDANT leur pause :
  // [{ tache, champ: 'echeance' | 'rappel', date }].
  function aReprendre(taches, periode, vacances, maintenant) {
    const debut = minuit(periode.debut), fin = minuit(periode.fin, 1);
    const pendant = iso => Boolean(iso) && new Date(iso) >= debut && new Date(iso) < fin;
    const liste = [];
    for (const t of taches) {
      if (t.faiteLe || estGardee(t, periode) || estEnPause(t, vacances, maintenant)) continue;
      if (pendant(t.echeance)) liste.push({ tache: t, champ: 'echeance', date: new Date(t.echeance) });
      // Récurrente avec une échéance encore à venir : on n'y touche pas (l'écart
      // rappel → échéance sert à toutes ses dates suivantes).
      else if (pendant(t.rappel) && !(t.recurrence && t.echeance)) liste.push({ tache: t, champ: 'rappel', date: new Date(t.rappel) });
    }
    return liste;
  }

  // Le même horaire que "date", mais le jour 'AAAA-MM-JJ'.
  function memeHeureLe(jour, date) {
    const d = minuit(jour);
    d.setHours(date.getHours(), date.getMinutes());
    return d;
  }

  // Les jours où l'on peut replacer une tâche (les 7 prochains), en gardant
  // son heure : jamais dans le passé, un jour où son moment de vie existe
  // (« Travail » : pas le week-end), avant son échéance si c'est le rappel
  // qu'on déplace, et avant la prochaine date d'une récurrente.
  function joursPossibles(reprise, moments, vacances, maintenant) {
    const { tache: t, champ, date } = reprise;
    const prochaine = t.recurrence ? TDA.recurrence.suivante(t.recurrence, new Date(t.rappel)) : null;
    const limite = champ === 'rappel' && t.echeance ? new Date(t.echeance) : prochaine;
    const moment = moments.find(m => m.id === t.moment);
    const joursDuMoment = moment ? moment.plages.flatMap(p => p.jours) : [];
    return Array.from({ length: TDA.config.VACANCES.REPRISE_SUR_JOURS }, (_, i) => texteDuJour(minuit(texteDuJour(maintenant), i)))
      .filter(jour => {
        const nouvelle = memeHeureLe(jour, date);
        return nouvelle > maintenant && (!limite || nouvelle < limite)
          && (!joursDuMoment.length || joursDuMoment.includes(nouvelle.getDay()))
          && !estEnPause(t, vacances, nouvelle);
      });
  }

  // Propose un jour pour chaque tâche, la plus prioritaire d'abord, sans
  // dépasser REPRISE_PAR_JOUR par jour (s'il y en a trop : le jour le moins
  // chargé). Renvoie [{ tache, champ, date, jours, jour }] ; une tâche qu'on
  // ne peut placer nulle part n'y est pas (elle reste simplement à faire).
  function proposerJours(reprises, moments, vacances, maintenant) {
    const charge = {};
    const rang = TDA.priorite.trier(reprises.map(r => r.tache), maintenant).map(t => t.id);
    return [...reprises]
      .sort((a, b) => rang.indexOf(a.tache.id) - rang.indexOf(b.tache.id))
      .map(r => ({ ...r, jours: joursPossibles(r, moments, vacances, maintenant) }))
      .filter(r => r.jours.length)
      .map(r => {
        const nombre = jour => charge[jour] || 0;
        const jour = r.jours.find(j => nombre(j) < TDA.config.VACANCES.REPRISE_PAR_JOUR)
          || [...r.jours].sort((a, b) => nombre(a) - nombre(b))[0];
        charge[jour] = nombre(jour) + 1;
        return { ...r, jour };
      });
  }

  // Replace une tâche au jour choisi (MODIFIE la tâche). Le rappel suit
  // l'échéance, avec le même écart. D'ici là, elle attend dans « Reportées ».
  function deplacer({ tache: t, champ, date }, jour, maintenant) {
    const nouvelle = memeHeureLe(jour, date);
    if (champ === 'echeance') {
      if (t.rappel) t.rappel = new Date(new Date(t.rappel).getTime() + (nouvelle - date)).toISOString();
      t.echeance = nouvelle.toISOString();
    } else {
      t.rappel = nouvelle.toISOString();
      t.rappelAvant = null;            // ce n'est plus « X jours avant l'échéance »
    }
    if (t.rappel) t.rappelEnvoye = new Date(t.rappel) <= maintenant;
    const debutDuJour = minuit(jour);
    t.reporteJusqua = debutDuJour > maintenant ? debutDuJour.toISOString() : null;
    if (t.reporteJusqua) t.commenceeLe = null;
  }

  return { periodesA, estGardee, estEnPause, bornes, sauterDate, momentsCoupes, aVoirAvant, ressembleAUnMedicament,
           periodeDeRetour, aReprendre, proposerJours, deplacer };
})();
