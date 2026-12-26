/* =====================================================================
   adaptation.js — « ON L'ADAPTE ? » ET L'ONGLET 🤝 « ENSEMBLE »
   ---------------------------------------------------------------------
   Une tâche reportée souvent (« ⏭ Pas maintenant ») est souvent une tâche
   mal taillée : trop grosse, floue, désagréable, au mauvais moment…
   Au bout de quelques reports (config ADAPTATION.SEUIL_REPORTS), l'appli
   propose de l'ADAPTER. Chaque blocage choisi mène à une adaptation
   (liste et explications dans config.js, ADAPTATION.BLOCAGES).

   Une tâche peut aussi être mise de côté pour être faite AVEC QUELQU'UN
   (champ "aide") : elle quitte la liste « Maintenant » pour l'onglet
   🤝 « Ensemble »,
   et un rappel chaque semaine propose de caler un moment ensemble.

   Les champs ajoutés aux tâches :
     reports              : nombre de « Pas maintenant » depuis la dernière adaptation
     adaptationProposeeLe : quand on l'a proposé pour la dernière fois (texte ISO)
     plan                 : un petit texte affiché sur la carte (« Si…, alors… »)
     aide                 : { avec: 'Léa' ou '', depuis: texte ISO } ou null

   Ce fichier ne touche ni à l'écran ni au stockage (testable seul).
   ===================================================================== */

window.TDA = window.TDA || {};

TDA.adaptation = (function () {

  const { JOUR_MS } = TDA.outils;
  const A = () => TDA.config.ADAPTATION;

  /* ---------- 1. Quand proposer ? ---------- */

  // Un « Pas maintenant » de plus.
  function compterReport(tache) {
    tache.reports = (tache.reports || 0) + 1;
  }

  // Faut-il proposer d'adapter cette tâche maintenant ?
  // Oui si elle a été reportée assez souvent, et si on ne l'a pas déjà
  // proposé ces derniers jours (pour ne jamais harceler).
  function aProposer(tache, maintenant = new Date()) {
    if (tache.faiteLe || tache.aide) return false;
    if ((tache.reports || 0) < A().SEUIL_REPORTS) return false;
    if (!tache.adaptationProposeeLe) return true;
    return maintenant - new Date(tache.adaptationProposeeLe) >= A().REPROPOSER_APRES_JOURS * JOUR_MS;
  }

  // On vient de le proposer (même si la personne a choisi « Laisser comme ça »).
  function noterProposee(tache, maintenant = new Date()) {
    tache.adaptationProposeeLe = maintenant.toISOString();
  }

  /* ---------- 2. Les adaptations ---------- */

  const trouverBlocage = id => A().BLOCAGES.find(b => b.id === id);

  // Ajoute une étape EN TÊTE (c'est elle qu'on fera en premier).
  function ajouterEtapeEnTete(tache, texte) {
    tache.etapes = [{ texte, fait: false }, ...(tache.etapes || [])];
  }

  // Applique l'adaptation choisie. "reponses" : les textes saisis
  // ({ texte } ou, pour « Si…, alors… », { si, alors }).
  // Renvoie false si la réponse est vide (rien n'est changé).
  // (Les types « aide » et « supprimer » sont traités à part.)
  function appliquer(tache, blocageId, reponses) {
    const b = trouverBlocage(blocageId);
    const texte = (reponses.texte || '').trim();
    const si = (reponses.si || '').trim();
    const alors = (reponses.alors || '').trim();
    switch (b && b.type) {
      case 'etape':    if (!texte) return false; ajouterEtapeEnTete(tache, texte); break;
      case 'manque':   if (!texte) return false; ajouterEtapeEnTete(tache, 'Obtenir : ' + texte); break;
      case 'agreable': if (!texte) return false; tache.plan = '🎧 Je la fais ' + texte; break;
      case 'si-alors': if (!si || !alors) return false; tache.plan = planSiAlors(si, alors); break;
      default: return false;
    }
    tache.reports = 0;                // un nouveau départ
    return true;
  }

  // « Si je finis mon café, alors j'ouvre le courrier. »
  function planSiAlors(si, alors) {
    const sansPoint = t => t.replace(/[.!]+$/, '');
    return `Si ${sansPoint(si)}, alors ${sansPoint(alors)}.`;
  }

  /* ---------- 3. 🤝 Ensemble (avec quelqu'un) ---------- */

  const estAvecAide = tache => Boolean(tache.aide) && !tache.faiteLe;

  // La tâche part dans l'onglet 🤝. Elle n'est plus reportée ni en cours ;
  // le rappel posé par « Pas maintenant » est retiré (le rappel de
  // l'onglet, chaque semaine, prend le relais). L'échéance, elle, reste.
  function mettreAvecAide(tache, avec, maintenant = new Date()) {
    if (tache.reporteJusqua && tache.rappel === tache.reporteJusqua) tache.rappel = null;
    tache.reporteJusqua = null;
    tache.commenceeLe = null;
    tache.reports = 0;
    tache.aide = { avec: (avec || '').trim(), depuis: maintenant.toISOString() };
  }

  // Retour dans la liste habituelle.
  function retirerAide(tache) {
    tache.aide = null;
  }

  // Le message proposé pour prévenir la personne (menu Partager).
  function messageAide(tache) {
    const avec = tache.aide && tache.aide.avec ? ' ' + tache.aide.avec : '';
    return A().MESSAGE_AIDE.replace('{avec}', avec).replace('{titre}', tache.titre);
  }

  /* ---------- 4. Le rappel hebdomadaire ---------- */

  // Les réglages du rappel (etat.reglages), avec les valeurs par défaut de config.js.
  function reglageRappel(reglages = {}) {
    const R = A().RAPPEL_AIDE;
    return {
      actif: reglages.aideRappelActif !== undefined ? reglages.aideRappelActif : R.ACTIF,
      jour: reglages.aideRappelJour !== undefined ? Number(reglages.aideRappelJour) : R.JOUR,
      heure: reglages.aideRappelHeure || R.HEURE
    };
  }

  // Le prochain "jour" de la semaine à "heure", strictement après "maintenant".
  function prochainRappel(jour, heure, maintenant = new Date()) {
    const [h, min] = heure.split(':').map(Number);
    const d = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate(), h, min);
    d.setDate(d.getDate() + ((jour - d.getDay() + 7) % 7));
    if (d <= maintenant) d.setDate(d.getDate() + 7);
    return d;
  }

  // Les rappels à programmer sur le téléphone (natif.js) : les prochaines
  // semaines, seulement s'il y a des tâches dans l'onglet 🤝.
  // Chaque élément : { quand (texte ISO), nombre }. Les tâches en pause ce
  // jour-là (vacances.js) ne comptent pas ; aucune tâche = pas de rappel.
  function rappelsAVenir(taches, reglages, maintenant = new Date(), vacances = []) {
    const r = reglageRappel(reglages);
    if (!r.actif) return [];
    const liste = [];
    let quand = prochainRappel(r.jour, r.heure, maintenant);
    for (let i = 0; i < A().RAPPEL_AIDE.SEMAINES_A_L_AVANCE; i++) {
      const jour = quand;
      const nombre = taches.filter(t => estAvecAide(t) && !TDA.vacances.estEnPause(t, vacances, jour)).length;
      if (nombre) liste.push({ quand: quand.toISOString(), nombre });
      quand = new Date(quand.getFullYear(), quand.getMonth(), quand.getDate() + 7, quand.getHours(), quand.getMinutes());
    }
    return liste;
  }

  // Le texte de la notification : le NOMBRE de tâches, jamais leurs titres.
  function texteRappel(nombre) {
    return nombre > 1
      ? `${nombre} tâches t'attendent. Tu cales un moment avec quelqu'un ?`
      : 'Une tâche t\'attend. Tu cales un moment avec quelqu\'un ?';
  }

  return { compterReport, aProposer, noterProposee, trouverBlocage, appliquer, planSiAlors,
           estAvecAide, mettreAvecAide, retirerAide, messageAide,
           reglageRappel, prochainRappel, rappelsAVenir, texteRappel };
})();
