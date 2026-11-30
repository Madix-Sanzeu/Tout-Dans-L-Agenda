/* =====================================================================
   rappels.js — LES RAPPELS (calculs communs)
   ---------------------------------------------------------------------
   Deux mécanismes travaillent ensemble :
   1. ANDROID (voir natif.js) programme chaque rappel à l'avance, comme une
      alarme : il sonne même appli fermée, sans Internet. La liste des
      rappels à programmer est calculée ici (fonction aVenir).
   2. QUAND L'APPLI EST OUVERTE, elle vérifie toutes les 30 secondes
      (réglable dans config.js) si un rappel est arrivé : elle note la
      tâche "déjà rappelée" et affiche un petit bandeau dans l'appli.

   Rien ne sort du téléphone : aucun serveur.
   ===================================================================== */

window.TDA = window.TDA || {};

TDA.rappels = (function () {

  // Petit bandeau dans l'appli (fonction "afficherBandeau" fournie par app.js).
  function bandeau(texte) {
    if (TDA.app) TDA.app.afficherBandeau(texte);
  }

  // 60 → "1 h", 15 → "15 min"
  function delaiLisible(minutes) {
    return minutes % 60 === 0 ? (minutes / 60) + ' h' : minutes + ' min';
  }

  // Un rappel arrivé à l'heure, appli ouverte.
  function notifier(tache) {
    bandeau('⏰ ' + tache.titre);
  }

  // Rappel automatique AVANT l'heure (« Dans 1 h »), appli ouverte.
  function notifierAvant(tache, minutes) {
    bandeau('🔔 Dans ' + delaiLisible(minutes) + ' : ' + tache.titre);
  }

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

  function verifierAvant(tache, maintenant) {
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
      notifierAvant(tache, dus[0]);
      dus.forEach(m => faits.push(reference + '|' + m));
      modifie = true;
    }
    if (modifie) tache.preRappelsFaits = faits;
    return modifie;
  }

  // Parcourt les tâches et déclenche les rappels arrivés à l'heure.
  // Renvoie true si au moins une tâche a été modifiée (pour sauvegarder).
  function verifier(taches, maintenant = new Date()) {
    let modifie = false;
    for (const tache of taches) {
      if (tache.faiteLe) continue;
      // Les rappels automatiques (1 h et 15 min avant) : même sans rappel choisi.
      if (verifierAvant(tache, maintenant)) modifie = true;
      if (!tache.rappel || tache.rappelEnvoye) continue;
      if (new Date(tache.rappel) <= maintenant) {
        notifier(tache);
        tache.rappelEnvoye = true;   // pour ne pas sonner deux fois
        modifie = true;
      }
    }
    return modifie;
  }

  // LA LISTE DES RAPPELS À VENIR, que natif.js donne à Android.
  // Chaque élément : { tacheId, quand (texte ISO), titre, avant }.
  // - le rappel choisi (facultatif) ;
  // - les rappels AUTOMATIQUES « Dans 1 h » et « Dans 15 min »
  //   (config PRE_RAPPELS_MINUTES), avec un champ "avant" (en minutes),
  //   calculés avant l'ÉCHÉANCE, sinon avant le RAPPEL (heureDeReference) ;
  // - pour une tâche RÉCURRENTE, les prochaines dates à l'avance : ainsi le
  //   rappel du médicament de demain sonne même si l'appli n'est pas rouverte.
  function aVenir(taches) {
    const maintenant = new Date();
    const R = TDA.config.RECURRENCE;
    const liste = [];
    // Ajoute les rappels automatiques avant une heure de référence.
    const ajouterAvant = (idBase, reference, titre) => {
      if (!reference) return;
      for (const avant of TDA.config.PRE_RAPPELS_MINUTES) {
        const date = new Date(new Date(reference).getTime() - avant * TDA.outils.MINUTE_MS);
        if (date > maintenant) liste.push({ tacheId: idBase + '@' + avant, quand: date.toISOString(), titre, avant });
      }
    };
    for (const t of taches) {
      if (t.faiteLe) continue;
      const titre = t.titre.slice(0, 140);
      // Le rappel choisi (facultatif)
      if (t.rappel && !t.rappelEnvoye && new Date(t.rappel) > maintenant) {
        liste.push({ tacheId: t.id, quand: t.rappel, titre });
      }
      // Les rappels automatiques (1 h et 15 min avant)
      ajouterAvant(t.id, heureDeReference(t), titre);
      if (t.recurrence && t.rappel) {
        // Chaque date a son propre identifiant : "idDeLaTache~1", "~2"...
        // L'échéance suit le rappel avec le même écart.
        const ecart = t.echeance ? new Date(t.echeance) - new Date(t.rappel) : 0;
        const depuis = new Date(Math.max(maintenant, new Date(t.rappel)));
        TDA.recurrence.prochaines(t.recurrence, depuis, R.A_L_AVANCE_NOMBRE, R.A_L_AVANCE_JOURS)
          .forEach((date, i) => {
            const id = t.id + '~' + (i + 1);
            liste.push({ tacheId: id, quand: date.toISOString(), titre });
            ajouterAvant(id, new Date(date.getTime() + ecart).toISOString(), titre);
          });
      }
    }
    return liste;
  }

  return { verifier, heureDeReference, aVenir, delaiLisible };
})();
