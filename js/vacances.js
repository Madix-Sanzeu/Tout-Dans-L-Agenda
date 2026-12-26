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

   Ce fichier ne touche ni à l'écran ni au stockage (testable seul).
   ===================================================================== */

window.TDA = window.TDA || {};

TDA.vacances = (function () {

  const { JOUR_MS, texteDuJour } = TDA.outils;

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
    const minuit = (jour, decalage) => {
      const [a, m, j] = jour.split('-').map(Number);
      return new Date(a, m - 1, j + decalage).getTime();
    };
    return vacances.filter(p => p.debut <= p.fin)
      .flatMap(p => [minuit(p.debut, 0), minuit(p.fin, 1)]);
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

  return { periodesA, estGardee, estEnPause, bornes, sauterDate };
})();
