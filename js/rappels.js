/* =====================================================================
   rappels.js — LES RAPPELS (calculs communs)
   ---------------------------------------------------------------------
   Deux mécanismes travaillent ensemble :
   1. ANDROID (voir natif.js) programme chaque rappel à l'avance, comme une
      alarme : il sonne même appli fermée, sans Internet. La liste des
      rappels à programmer est calculée ici (fonction aVenir).
   2. QUAND L'APPLI EST OUVERTE, elle vérifie toutes les 30 secondes
      (réglable dans config.js) si un rappel est arrivé : elle note la
      tâche "déjà rappelée" et prévient (app.js affiche un petit bandeau).
   Ce fichier ne fait que des CALCULS : il ne touche jamais l'écran.

   Rien ne sort du téléphone : aucun serveur.
   ===================================================================== */

window.TDA = window.TDA || {};

TDA.rappels = (function () {

  // 60 → "1 h", 15 → "15 min"
  function delaiLisible(minutes) {
    return minutes % 60 === 0 ? (minutes / 60) + ' h' : minutes + ' min';
  }

  // Les textes des rappels quand l'appli est ouverte.
  const texteRappel = tache => '⏰ ' + tache.titre;
  const texteAvant = (tache, minutes) => '🔔 Dans ' + delaiLisible(minutes) + ' : ' + tache.titre;

  // Les rappels "avant l'heure" de toutes les tâches (1 h avant, 15 min
  // avant : voir config.js). On note dans la tâche ceux déjà faits, sous la
  // forme "date du rappel|minutes", pour ne pas les refaire.
  // L'heure avant laquelle on prévient automatiquement (1 h et 15 min avant) :
  // l'ÉCHÉANCE si la tâche en a une ; sinon son RAPPEL (tâche sans échéance,
  // ex. un médicament). Rien pour une tâche sans échéance reportée avec
  // « Pas maintenant » (pas de « Dans 1 h » en plus du report), ni pour une
  // tâche sans échéance ni rappel.
  function heureDeReference(tache) {
    if (tache.echeance) return tache.echeance;
    if (!tache.rappel) return null;
    if (tache.reporteJusqua && tache.reporteJusqua === tache.rappel) return null;
    return tache.rappel;
  }

  function verifierAvant(tache, maintenant, prevenir) {
    const reference = heureDeReference(tache);
    if (!reference) return false;
    const heure = new Date(reference);
    if (heure <= maintenant) return false;
    // On ne garde que les marques de l'heure actuelle (les anciennes ne servent plus).
    const faits = (tache.preRappelsFaits || []).filter(m => m.startsWith(reference + '|'));
    let modifie = faits.length !== (tache.preRappelsFaits || []).length;
    // Du plus tôt au plus tard ; si plusieurs sont dus (appli rouverte tard),
    // on ne montre que le plus proche de l'heure.
    const dus = TDA.config.PRE_RAPPELS_MINUTES
      .filter(m => heure - m * TDA.outils.MINUTE_MS <= maintenant && !faits.includes(reference + '|' + m))
      .sort((a, b) => a - b);
    if (dus.length) {
      prevenir(texteAvant(tache, dus[0]));
      dus.forEach(m => faits.push(reference + '|' + m));
      modifie = true;
    }
    if (modifie) tache.preRappelsFaits = faits;
    return modifie;
  }

  // Le rappel CHOISI dans le formulaire, s'il est arrivé. Tombé pendant une
  // pause (vacances) : noté sans bruit. Renvoie true si la tâche a changé.
  function verifierChoisi(tache, maintenant, prevenir, vacances) {
    if (!tache.rappel || tache.rappelEnvoye || new Date(tache.rappel) > maintenant) return false;
    if (!TDA.vacances.estEnPause(tache, vacances, new Date(tache.rappel))) prevenir(texteRappel(tache));
    tache.rappelEnvoye = true;   // pour ne pas sonner deux fois
    return true;
  }

  // Parcourt les tâches et déclenche les rappels arrivés à l'heure.
  // "prevenir" est la fonction qui montre le texte (app.js : le bandeau).
  // Renvoie true si au moins une tâche a été modifiée (pour sauvegarder).
  // "moments" (facultatif) : hors du moment de vie de la tâche, rien ne
  // s'affiche (les « Dans 1 h / 15 min » passés sont notés sans bruit ; le
  // rappel choisi attend le début du moment).
  // "vacances" (facultatif) : une tâche en pause se tait ; un rappel tombé
  // pendant sa pause est noté sans bruit au retour (pas de rafale).
  function verifierArrives(taches, maintenant = new Date(), prevenir = () => {}, moments = null, vacances = []) {
    let modifie = false;
    for (const tache of taches) {
      if (tache.faiteLe) continue;
      const silence = TDA.vacances.estEnPause(tache, vacances, maintenant)
        || (Boolean(moments) && !TDA.moments.estActif(moments, tache.moment, maintenant));
      // Les rappels automatiques (1 h et 15 min avant) : même sans rappel choisi.
      if (verifierAvant(tache, maintenant, silence ? () => {} : prevenir)) modifie = true;
      if (!silence && verifierChoisi(tache, maintenant, prevenir, vacances)) modifie = true;
    }
    return modifie;
  }

  // LA LISTE DES RAPPELS À VENIR, que natif.js donne à Android.
  // Chaque élément : { tacheId, quand (texte ISO), titre, avant }.
  // - le rappel choisi (facultatif) ;
  // - les rappels AUTOMATIQUES « Dans 1 h » et « Dans 15 min »
  //   (config PRE_RAPPELS_MINUTES), avec un champ "avant" (en minutes),
  //   calculés avant l'ÉCHÉANCE, sinon avant le RAPPEL (heureDeReference) ;
  // - « C'est l'heure ! » à l'heure de l'ÉCHÉANCE (champ "aLHeure": true) ;
  // - pour une tâche RÉCURRENTE, les prochaines dates à l'avance : ainsi le
  //   rappel du médicament de demain sonne même si l'appli n'est pas rouverte.
  // Ajoute à "liste" les rappels automatiques AVANT une heure de référence
  // (1 h et 15 min avant : config PRE_RAPPELS_MINUTES), s'ils sont encore à venir.
  function ajouterAvant(liste, maintenant, idBase, reference, titre) {
    if (!reference) return;
    for (const avant of TDA.config.PRE_RAPPELS_MINUTES) {
      const date = new Date(new Date(reference).getTime() - avant * TDA.outils.MINUTE_MS);
      if (date > maintenant) liste.push({ tacheId: idBase + '@' + avant, quand: date.toISOString(), titre, avant });
    }
  }

  // Ajoute « C'est l'heure ! » à l'heure de l'ÉCHÉANCE (config RAPPEL_A_L_ECHEANCE),
  // sauf si le rappel choisi tombe déjà pile à ce moment (sinon deux notifications).
  const memeHeure = (a, b) => Boolean(a && b) && new Date(a).getTime() === new Date(b).getTime();
  function ajouterALHeure(liste, maintenant, idBase, echeance, rappel, titre) {
    if (!TDA.config.RAPPEL_A_L_ECHEANCE || !echeance || memeHeure(echeance, rappel)) return;
    if (new Date(echeance) > maintenant) liste.push({ tacheId: idBase + '@echeance', quand: echeance, titre, aLHeure: true });
  }

  // Tâche RÉCURRENTE : les prochaines dates à l'avance, chacune avec son
  // identifiant ("idDeLaTache~1", "~2"...). L'échéance suit le rappel avec le même écart.
  // Les dates en pause (vacances) sont sautées AVANT de garder les 14
  // premières : sinon de longues vacances mangeraient les rappels du retour.
  function ajouterRecurrentes(liste, maintenant, t, titre, vacances) {
    const R = TDA.config.RECURRENCE;
    const ecart = t.echeance ? new Date(t.echeance) - new Date(t.rappel) : 0;
    const depuis = new Date(Math.max(maintenant, new Date(t.rappel)));
    TDA.recurrence.prochaines(t.recurrence, depuis, vacances.length ? R.A_L_AVANCE_JOURS : R.A_L_AVANCE_NOMBRE, R.A_L_AVANCE_JOURS)
      .filter(date => !TDA.vacances.estEnPause(t, vacances, date))
      .slice(0, R.A_L_AVANCE_NOMBRE)
      .forEach((date, i) => {
        const id = t.id + '~' + (i + 1);
        liste.push({ tacheId: id, quand: date.toISOString(), titre });
        const echeanceDeLaDate = new Date(date.getTime() + ecart).toISOString();
        ajouterAvant(liste, maintenant, id, echeanceDeLaDate, titre);
        if (t.echeance) ajouterALHeure(liste, maintenant, id, echeanceDeLaDate, date.toISOString(), titre);
      });
  }

  // RAPPELS HORS DU MOMENT DE VIE (demande de Max, 06/12) : un rappel
  // d'une tâche « Travail » qui tomberait pendant le temps libre ne sonne
  // pas. Il est remplacé par UN rappel « C'est le moment ! » au début du
  // prochain créneau du moment (plusieurs rappels décalés au même début =
  // un seul). Rien ne change pour « N'importe quand ».
  function selonLeMoment(rappels, tache, moments) {
    if (!moments || !tache.moment || tache.moment === 'partout') return rappels;
    const gardes = [];
    const decales = new Map();
    for (const r of rappels) {
      const quand = new Date(r.quand);
      const debut = TDA.moments.estActif(moments, tache.moment, quand) ? null : TDA.moments.prochainDebut(moments, tache.moment, quand);
      if (!debut) { gardes.push(r); continue; }   // dans le moment (ou moment sans créneau) : inchangé
      const cle = debut.toISOString();
      if (!decales.has(cle)) decales.set(cle, { tacheId: r.tacheId.split('@')[0] + '@moment' + debut.getTime(), quand: cle, titre: r.titre });
    }
    const dejaLa = new Set(gardes.map(r => new Date(r.quand).getTime()));
    return gardes.concat([...decales.values()].filter(r => !dejaLa.has(new Date(r.quand).getTime())));
  }

  // "moments" (facultatif) : les moments de vie, pour décaler les rappels
  // tombés hors du moment de leur tâche (voir selonLeMoment).
  // "maintenant" (facultatif) : pour les calculs d'avance et les tests.
  // "vacances" (facultatif) : aucun rappel pour une tâche pendant sa pause.
  // On regarde l'heure prévue, puis l'heure décalée au début du créneau.
  function aVenir(taches, moments = null, maintenant = new Date(), vacances = []) {
    const liste = [];
    for (const t of taches) {
      if (t.faiteLe) continue;
      const titre = t.titre.slice(0, 140);
      const rappels = [];
      const horsPause = r => !TDA.vacances.estEnPause(t, vacances, new Date(r.quand));
      // Le rappel choisi (facultatif)
      if (t.rappel && !t.rappelEnvoye && new Date(t.rappel) > maintenant) {
        rappels.push({ tacheId: t.id, quand: t.rappel, titre });
      }
      // Les rappels automatiques (1 h et 15 min avant)…
      ajouterAvant(rappels, maintenant, t.id, heureDeReference(t), titre);
      // … et à l'heure de l'échéance
      ajouterALHeure(rappels, maintenant, t.id, t.echeance, t.rappel, titre);
      if (t.recurrence && t.rappel) ajouterRecurrentes(rappels, maintenant, t, titre, vacances);
      liste.push(...selonLeMoment(rappels.filter(horsPause), t, moments).filter(horsPause));
    }
    return liste;
  }

  // Le texte de la notification d'un rappel de aVenir. Le NOM de la tâche
  // va sur la 2ᵉ ligne (choix de Max, 12/12 : plus de lettres visibles quand
  // la notification est repliée) :
  // { titre: '🔔 Dans 15 min' / '⏰ C'est l'heure !' / '⏰ C'est le moment !', texte: 'Ranger' }
  function texteNotification(r) {
    return {
      titre: r.avant ? '🔔 Dans ' + delaiLisible(r.avant) : (r.aLHeure ? '⏰ C\'est l\'heure !' : '⏰ C\'est le moment !'),
      texte: r.titre || TDA.config.NOM
    };
  }

  return { verifierArrives, heureDeReference, aVenir, delaiLisible, texteNotification };
})();
