/* =====================================================================
   rappels.js — LES NOTIFICATIONS
   ---------------------------------------------------------------------
   Phase 1 : l'appli vérifie toutes les 30 secondes (réglable dans
   config.js) si une tâche a un rappel arrivé à échéance, et affiche
   une notification du système.

   ⚠️ Limite importante : cela ne fonctionne que si l'appli est OUVERTE
   (ou en arrière-plan récent). Pour des rappels appli fermée, il faudra
   en phase 2 un petit serveur qui envoie des notifications "push".

   Si l'utilisateur refuse les notifications, on affiche quand même
   un bandeau dans l'appli (fonction "afficherBandeau" fournie par app.js).
   ===================================================================== */

window.TDA = window.TDA || {};

TDA.rappels = (function () {

  // Les notifications sont-elles disponibles dans ce navigateur ?
  function disponibles() {
    return 'Notification' in window;
  }

  // Demande l'autorisation (le navigateur affiche sa propre fenêtre).
  // "async" + "await" : on attend la réponse de l'utilisateur.
  async function demanderAutorisation() {
    if (!disponibles()) return 'indisponible';
    if (Notification.permission === 'default') {
      return await Notification.requestPermission();
    }
    return Notification.permission; // 'granted' (oui) ou 'denied' (non)
  }

  // Affiche une notification pour une tâche.
  async function notifier(tache) {
    const titre = '⏰ ' + tache.titre;
    const options = { body: TDA.config.NOM + ' — c\'est le moment !', icon: 'icone.svg', tag: tache.id };

    if (disponibles() && Notification.permission === 'granted') {
      try {
        // Sur téléphone, il faut passer par le "service worker" (voir sw.js).
        const sw = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
        if (sw) { await sw.showNotification(titre, options); return; }
        new Notification(titre, options);   // sur ordinateur, ceci suffit
        return;
      } catch (e) {
        console.warn('Notification impossible, on passe au bandeau', e);
      }
    }
    // Plan B : un bandeau dans l'appli.
    if (TDA.app) TDA.app.afficherBandeau(titre);
  }

  // Rappel automatique AVANT l'heure (« Dans 1 h »).
  async function notifierAvant(tache, minutes) {
    const delai = minutes % 60 === 0 ? (minutes / 60) + ' h' : minutes + ' min';
    const titre = '🔔 Dans ' + delai + ' : ' + tache.titre;
    if (disponibles() && Notification.permission === 'granted') {
      try {
        const sw = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
        const options = { body: TDA.config.NOM, icon: 'icone.svg', tag: tache.id + '@' + minutes };
        if (sw) { await sw.showNotification(titre, options); return; }
        new Notification(titre, options);
        return;
      } catch (e) { /* on passe au bandeau */ }
    }
    if (TDA.app) TDA.app.afficherBandeau(titre);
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
      .filter(m => heure - m * 60000 <= maintenant && !faits.includes(reference + '|' + m))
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

  return { disponibles, demanderAutorisation, verifier, heureDeReference };
})();
