/* =====================================================================
   stockage.js — ENREGISTRER ET RELIRE LES DONNÉES
   ---------------------------------------------------------------------
   Tout est stocké SUR LE TÉLÉPHONE, dans la mémoire de l'appli, grâce à
   "localStorage" (un petit espace clé → texte propre à l'appli).
   - Avantage : rien ne sort du téléphone, aucun serveur, aucun compte.
   - Limite   : pas de synchronisation entre appareils, et si l'appli est
                désinstallée, tout part → d'où la sauvegarde dans un
                fichier (boutons "Sauvegarder" / "Restaurer").

   Les données sont converties en texte avec JSON.stringify (objet → texte)
   et relues avec JSON.parse (texte → objet).

   Le reste de l'appli n'accède JAMAIS directement à localStorage : il
   appelle TDA.stockage.lireTaches(), etc. Pour changer de façon de ranger
   les données, seul ce fichier devra changer.
   ===================================================================== */

window.TDA = window.TDA || {};

TDA.stockage = (function () {

  // Les "clés" sous lesquelles on range les données.
  const CLE_TACHES = 'tda.taches';
  const CLE_MOMENTS = 'tda.moments';
  const CLE_VACANCES = 'tda.vacances';

  // Lit une clé et la transforme en objet. Si rien n'existe ou si le
  // contenu est abîmé, on renvoie la valeur par défaut au lieu de planter.
  function lire(cle, valeurParDefaut) {
    try {
      const texte = localStorage.getItem(cle);
      return texte ? JSON.parse(texte) : valeurParDefaut;
    } catch (erreur) {
      console.warn('Lecture impossible de', cle, erreur);
      return valeurParDefaut;
    }
  }

  // Transforme un objet en texte et l'enregistre.
  function ecrire(cle, valeur) {
    try {
      localStorage.setItem(cle, JSON.stringify(valeur));
    } catch (erreur) {
      console.warn('Écriture impossible de', cle, erreur);
    }
  }

  // Ménage : l'ancienne version web rangeait ici l'état des rappels "push"
  // (supprimés le 30/11). On efface cette donnée devenue inutile.
  try { localStorage.removeItem('tda.push'); } catch (e) { /* indisponible */ }

  // Ce qu'on "exporte" : les seules fonctions visibles depuis les autres fichiers.
  return {
    lireTaches: () => lire(CLE_TACHES, []),
    ecrireTaches: (taches) => ecrire(CLE_TACHES, taches),

    // Au premier lancement, on copie les moments par défaut de config.js.
    lireMoments: () => lire(CLE_MOMENTS, null) || structuredClone(TDA.config.MOMENTS_PAR_DEFAUT),
    ecrireMoments: (moments) => ecrire(CLE_MOMENTS, moments),

    // Les périodes de vacances (voir vacances.js). [] = aucune.
    lireVacances: () => lire(CLE_VACANCES, []),
    ecrireVacances: (vacances) => ecrire(CLE_VACANCES, vacances),

    // Résultat de la dernière vérification des rappels (voir natif.js),
    // affiché dans ⚙️ : { quand, ok, message }. null = jamais vérifié.
    lireVerifRappels: () => lire('tda.verifRappels', null),
    ecrireVerifRappels: (etat) => ecrire('tda.verifRappels', etat),

    // Demande au système de NE PAS effacer nos données de lui-même
    // (il le fait parfois quand le téléphone manque de place).
    // Ça ne protège pas d'un effacement manuel : d'où la sauvegarde.
    // Renvoie une "promesse" de true / false (false = refusé ou non géré).
    demanderPersistance: function () {
      if (!navigator.storage || !navigator.storage.persist) return Promise.resolve(false);
      return navigator.storage.persisted()
        .then(dejaPersistant => dejaPersistant || navigator.storage.persist())
        .catch(() => false);
    },

    // Date (texte ISO) de la dernière sauvegarde faite, ou null si jamais.
    lireDerniereSauvegarde: () => lire('tda.derniereSauvegarde', null),
    noterSauvegarde: () => ecrire('tda.derniereSauvegarde', new Date().toISOString()),

    // Date du dernier rappel "pensez à sauvegarder" (pour ne pas insister).
    lireDernierRappelSauvegarde: () => lire('tda.dernierRappelSauvegarde', null),
    noterRappelSauvegarde: () => ecrire('tda.dernierRappelSauvegarde', new Date().toISOString()),

    // Le verrouillage de l'appli (voir verrou.js) : null = pas de verrou, sinon
    // { code: { sel, empreinte, iterations }, biometrie: true/false }.
    // Le code n'est JAMAIS rangé en clair : seulement son "empreinte".
    lireVerrou: () => lire('tda.verrou', null),
    ecrireVerrou: (verrou) => {
      if (verrou) ecrire('tda.verrou', verrou);
      else try { localStorage.removeItem('tda.verrou'); } catch (e) { /* indisponible */ }
    },

    // Erreurs de code au verrouillage : { erreurs, attendreJusqua }. Rangées pour
    // qu'on ne puisse pas "remettre le compteur à zéro" en fermant l'appli.
    lireEssaisVerrou: () => lire('tda.verrouEssais', { erreurs: 0, attendreJusqua: 0 }),
    ecrireEssaisVerrou: (essais) => ecrire('tda.verrouEssais', essais),

    // Petits réglages divers, ex. { widgetTitres: false, enCoursActif: false, retourBalayage: '30s' } (voir ecran-reglages.js).
    lireReglages: () => lire('tda.reglages', {}),
    ecrireReglages: (reglages) => ecrire('tda.reglages', reglages),

    // Le suivi du cycle (OPTION, voir cycle.js). null = désactivé.
    // Données de santé : elles restent sur l'appareil et ne sont PAS mises
    // dans le fichier de sauvegarde (non chiffré) pour l'instant.
    lireCycle: () => lire('tda.cycle', null),
    ecrireCycle: (cycle) => {
      if (cycle) ecrire('tda.cycle', cycle);
      else try { localStorage.removeItem('tda.cycle'); } catch (e) { /* indisponible */ }
    },

    // Sauvegarde complète dans un seul objet (pour le bouton "Sauvegarder").
    exporter: function () {
      return {
        application: 'Tout Dans l\'Agenda',
        version: 1,
        exporteLe: new Date().toISOString(),
        taches: lire(CLE_TACHES, []),
        moments: lire(CLE_MOMENTS, TDA.config.MOMENTS_PAR_DEFAUT),
        vacances: lire(CLE_VACANCES, [])
      };
    },

    // Restaure une sauvegarde. Renvoie true si le fichier avait l'air valide.
    importer: function (donnees) {
      if (!donnees || !Array.isArray(donnees.taches)) return false;
      ecrire(CLE_TACHES, donnees.taches);
      if (Array.isArray(donnees.moments)) ecrire(CLE_MOMENTS, donnees.moments);
      // (absent des sauvegardes d'avant tda-v56 : on garde alors les périodes actuelles)
      if (Array.isArray(donnees.vacances)) ecrire(CLE_VACANCES, donnees.vacances);
      return true;
    }
  };
})();
