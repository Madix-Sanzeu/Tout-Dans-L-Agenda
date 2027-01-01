/* =====================================================================
   programme.js — LE « PROGRAMME » DE LA TÂCHE DU MOMENT, CALCULÉ À L'AVANCE
   ---------------------------------------------------------------------
   Problème : appli FERMÉE, aucun JavaScript ne tourne. La notification
   « tâche du moment » et le widget ne peuvent donc pas recalculer
   l'ordre des tâches quand un moment de vie commence, qu'un report se
   termine, qu'une échéance approche…

   Solution : pendant que l'appli est ouverte, on calcule D'AVANCE, pour
   les prochaines heures (PROGRAMME.HEURES), la liste des tâches du moment
   à chaque instant où elle peut changer. On obtient des « étapes » :

     { des: 1764500400000,             // à partir de quand (millisecondes)
       ordre: [['id1', 1], ['id2', 3]], // les tâches du moment, dans l'ordre
                                        // de priorité, avec leur case (1 à 4)
       enCours: 'id1' ou null }         // la tâche commencée (▶️ Je commence)

   L'outil Java TacheDuMomentTDA (android-ressources/java) garde ce
   programme, affiche la bonne étape au bon moment (alarme Android) et
   met le widget à jour, même appli fermée ; il y joue aussi les RAPPELS
   (section 3). Java ne CALCULE rien : toute
   la logique des priorités reste ici, en JavaScript, testée.

   Ce fichier ne touche ni à l'écran ni au stockage (testable seul).
   ===================================================================== */

window.TDA = window.TDA || {};

TDA.programme = (function () {

  const { MINUTE_MS, HEURE_MS, JOUR_MS } = TDA.outils;

  /* ---------- 1. L'état à un instant donné ---------- */

  // Une tâche récurrente dont le rappel est encore loin attend à part
  // (zone « Récurrentes à venir ») : elle n'est pas « du moment ».
  // Même règle que l'écran (ecran-liste.js, repartirTaches).
  function attendEncore(tache, quand) {
    const avance = TDA.config.RECURRENCE.AFFICHER_AVANT_MINUTES * MINUTE_MS;
    return Boolean(tache.recurrence) && new Date(tache.rappel) - quand > avance;
  }

  // Les tâches du moment à l'instant "quand", triées par priorité :
  // à faire, du moment de vie actif, pas reportées, pas mises de côté pour
  // être faites avec quelqu'un (onglet 🤝, champ "aide"). (C'est exactement
  // la liste qu'afficherait l'onglet Tâches à cet instant, sans « Tous les moments ».)
  // Les tâches en pause (vacances.js) n'y sont pas non plus.
  function tachesDuMoment(taches, moments, quand, vacances) {
    const actifs = TDA.moments.actifs(moments, quand);
    const candidates = taches.filter(t => !t.faiteLe && !t.aide && !attendEncore(t, quand) && !TDA.vacances.estEnPause(t, vacances, quand) && actifs.includes(t.moment));
    return TDA.priorite.trier(candidates, quand).filter(t => !TDA.priorite.estReportee(t, quand));
  }

  // L'étape à l'instant "quand" : { des, ordre, enCours }
  function etapeA(taches, moments, quand, vacances = []) {
    const enCours = taches.find(t => TDA.priorite.estEnCours(t, quand) && !TDA.vacances.estEnPause(t, vacances, quand));
    return {
      des: quand.getTime(),
      ordre: tachesDuMoment(taches, moments, quand, vacances).map(t => [t.id, t.quadrant]),
      enCours: enCours ? enCours.id : null
    };
  }

  /* ---------- 2. Les instants où la liste peut changer ---------- */

  // Les débuts et fins des plages des moments de vie, de la veille au
  // lendemain de la fin du programme (les plages qui passent minuit
  // commencent la veille).
  function bornesDesMoments(moments, debut, fin) {
    const instants = [];
    const jour = new Date(debut);
    jour.setHours(0, 0, 0, 0);
    jour.setDate(jour.getDate() - 1);
    for (; jour <= fin; jour.setDate(jour.getDate() + 1)) {
      for (const m of moments) {
        for (const plage of m.plages || []) {
          for (const heure of [plage.debut, plage.fin]) {
            const [h, min] = heure.split(':').map(Number);
            instants.push(new Date(jour.getFullYear(), jour.getMonth(), jour.getDate(), h, min).getTime());
          }
        }
      }
    }
    return instants;
  }

  // Les instants propres à une tâche : fin du report, entrée dans la
  // liste d'une récurrente, échéance et seuils qui changent son score ou
  // sa case (urgence), fin de « Nouveau ».
  function instantsDeLaTache(t) {
    const C = TDA.config;
    const instants = [];
    if (t.reporteJusqua) instants.push(new Date(t.reporteJusqua).getTime());
    if (t.recurrence && t.rappel) instants.push(new Date(t.rappel).getTime() - C.RECURRENCE.AFFICHER_AVANT_MINUTES * MINUTE_MS);
    if (t.creeLe) instants.push(new Date(t.creeLe).getTime() + C.NOUVEAU_DUREE_HEURES * HEURE_MS);
    if (t.echeance) {
      const echeance = new Date(t.echeance).getTime();
      // 0 = l'échéance elle-même ; puis les paliers du score et les règles d'urgence (en jours)
      const seuilsJours = [0, ...C.PALIERS_ECHEANCE.map(p => p.jours), C.REGLES.urgentSiEcheanceSousJours, C.REGLES.grosseTacheEcheanceJours];
      seuilsJours.forEach(j => instants.push(echeance - j * JOUR_MS));
    }
    return instants;
  }

  // Tous les instants à examiner, triés, sans doublon, entre maintenant
  // (exclu) et la fin du programme (incluse). On ajoute aussi chaque heure
  // pleine : le petit bonus « ⌛ En attente » grandit avec le temps.
  function instantsAExaminer(taches, moments, maintenant, fin) {
    const instants = [...bornesDesMoments(moments, maintenant, fin)];
    taches.filter(t => !t.faiteLe).forEach(t => instants.push(...instantsDeLaTache(t)));
    const heure = new Date(maintenant);
    heure.setMinutes(0, 0, 0);
    for (let h = heure.getTime() + HEURE_MS; h <= fin.getTime(); h += HEURE_MS) instants.push(h);
    return [...new Set(instants)]
      .filter(i => i > maintenant.getTime() && i <= fin.getTime())
      .sort((a, b) => a - b);
  }

  // Les vacances peuvent commencer ou finir APRÈS les 48 h du programme, appli
  // jamais rouverte : on ajoute donc le jour de chaque début et de chaque fin
  // à venir (PROGRAMME.VACANCES_JOURS), sinon la notification resterait figée.
  function instantsDesVacances(taches, moments, vacances, maintenant) {
    const limite = maintenant.getTime() + TDA.config.PROGRAMME.VACANCES_JOURS * JOUR_MS;
    return TDA.vacances.bornes(vacances)
      .filter(b => b > maintenant.getTime() && b <= limite)
      .flatMap(b => [b, ...instantsAExaminer(taches, moments, new Date(b), new Date(b + JOUR_MS))]);
  }

  /* ---------- 3. Les rappels, joués par la même notification ----------
     Depuis tda-v51, il n'y a plus qu'UNE notification (demande de Max,
     09/12) : à l'heure d'un rappel, Java remplace la tâche du moment par
     le rappel (il sonne une fois), puis la tâche du moment revient.
     Chaque rappel : { quand (ms), id (la TÂCHE, sans « @60 », « ~2 »…),
     nom (titre de la tâche), titre (avec 🔔 / ⏰), texte }. Le titre des rappels reste toujours visible (comme
     avant, quand ils étaient des notifications à part). */
  function rappelsAVenir(taches, moments, maintenant, vacances) {
    const tries = TDA.rappels.aVenir(taches, moments, maintenant, vacances)
      .map(r => ({ quand: new Date(r.quand).getTime(), id: r.tacheId.split(/[@~]/)[0], nom: r.titre, ...TDA.rappels.texteNotification(r) }))
      .sort((a, b) => a.quand - b.quand || a.id.localeCompare(b.id));
    return regrouperMemeMinute(tries).slice(0, TDA.config.PROGRAMME.MAX_RAPPELS);
  }

  // Plusieurs rappels à la MÊME heure (ex. 3 tâches « Travail » décalées au
  // début du créneau) : une seule notification peut les montrer. On garde
  // le premier, et son texte le dit : « C'est le moment ! · + 2 autres rappels ».
  function regrouperMemeMinute(tries) {
    const groupes = [];
    for (const r of tries) {
      const dernier = groupes[groupes.length - 1];
      if (dernier && dernier.quand === r.quand) dernier.autres++;
      else groupes.push({ ...r, autres: 0 });
    }
    return groupes.map(({ autres, ...r }) => (autres ? { ...r, titre: r.titre + TDA.config.EN_COURS.AUTRES_RAPPELS(autres) } : r));
  }

  /* ---------- 4. Le programme complet ---------- */

  // Deux étapes identiques (même ordre, même tâche en cours) ?
  const memeContenu = (a, b) => a.enCours === b.enCours && JSON.stringify(a.ordre) === JSON.stringify(b.ordre);

  // Renvoie { etapes: [...], titres: { id: 'titre' ou null }, rappels: [...], aFaire: [ids] }.
  // - on ne garde une étape que si elle CHANGE quelque chose ;
  // - au plus PROGRAMME.MAX_ETAPES étapes (Android garde le tout en mémoire) ;
  // - titres : seulement des tâches qui apparaissent dans le programme,
  //   et null si la personne a masqué le nom des tâches (⚙️).
  function calculer(taches, moments, afficherTitres, maintenant = new Date(), vacances = []) {
    const P = TDA.config.PROGRAMME;
    const fin = new Date(maintenant.getTime() + P.HEURES * HEURE_MS);
    const etapes = [etapeA(taches, moments, maintenant, vacances)];
    const instants = [...new Set([
      ...instantsAExaminer(taches, moments, maintenant, fin),
      ...instantsDesVacances(taches, moments, vacances, maintenant)
    ])].sort((a, b) => a - b);
    for (const instant of instants) {
      if (etapes.length >= P.MAX_ETAPES) break;
      const etape = etapeA(taches, moments, new Date(instant), vacances);
      if (!memeContenu(etape, etapes[etapes.length - 1])) etapes.push(etape);
    }
    const titres = {};
    for (const e of etapes) {
      const ids = e.ordre.map(([id]) => id).concat(e.enCours ? [e.enCours] : []);
      for (const id of ids) {
        const t = taches.find(x => x.id === id);
        // Le titre ENTIER (demande de Max, 09/12) : la notification l'affiche
        // en entier une fois dépliée ; le widget le coupe lui-même (2 lignes).
        titres[id] = afficherTitres ? t.titre : null;
      }
    }
    // aFaire : les tâches pas encore faites. Java s'en sert pour retirer
    // un rappel affiché dont la tâche a été cochée dans l'appli.
    const aFaire = taches.filter(t => !t.faiteLe).map(t => t.id);
    return { etapes, titres, rappels: rappelsAVenir(taches, moments, maintenant, vacances), aFaire };
  }

  return { calculer, etapeA };
})();
