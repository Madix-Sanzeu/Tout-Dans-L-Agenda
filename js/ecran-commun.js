/* =====================================================================
   ecran-commun.js — LE SOCLE COMMUN DE L'ÉCRAN
   ---------------------------------------------------------------------
   Ce que tous les fichiers « ecran-… » partagent :
   - L'ÉTAT : toutes les données en mémoire pendant que l'appli tourne ;
   - des raccourcis ($), les dates lisibles, le bandeau du bas, la fenêtre
     de confirmation ;
   - sauverEtAfficher() : la règle d'or — on modifie les données, on
     enregistre, puis on redessine tout (ecran-liste.js, afficher).
   À charger avant les autres fichiers « ecran-… » (voir index.html).
   ===================================================================== */

window.TDA = window.TDA || {};

TDA.ecran = (function () {


  /* ------------------------------------------------------------------
     1. L'ÉTAT : toutes les données en mémoire pendant que l'appli tourne
     ------------------------------------------------------------------ */
  const etat = {
    taches: [],          // la liste de toutes les tâches
    moments: [],         // les moments de vie (Travail, Perso...)
    vacances: [],        // les périodes de vacances (voir vacances.js)
    voirTout: false,     // case "Tous les moments" cochée ?
    tacheEnEdition: null, // id de la tâche ouverte dans le formulaire (null = nouvelle)
    onglet: 'taches',     // l'onglet affiché : 'taches', 'agenda' ou 'aide' (🤝 Ensemble)
    agenda: { mode: 'mois', jourChoisi: null }, // la vue de l'onglet Agenda (voir agenda.js)
    cycle: null,          // le suivi du cycle (null = option désactivée, voir cycle.js)
    reglages: {}          // petits réglages, ex. { widgetTitres: false } (absent = activé)
  };

  // Raccourci : $('liste') au lieu de document.getElementById('liste')
  const $ = (id) => document.getElementById(id);

  /* ------------------------------------------------------------------
     2. PETITS OUTILS
     ------------------------------------------------------------------ */

  // Fabrique un identifiant unique, ex. "lq3k9x-a8f2c"
  function nouvelId() {
    return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  // Protège le texte saisi avant de l'insérer dans la page (voir outils.js).
  const proteger = TDA.outils.proteger;
  const { MINUTE_MS, HEURE_MS, JOUR_MS } = TDA.outils;

  // Ramène un nombre entre un minimum et un maximum.
  const borner = (nombre, min, max) => Math.min(max, Math.max(min, nombre));
  // Copie d'une plage de config.js (pour ne jamais modifier l'original).
  const copiePlage = p => ({ ...p, jours: [...p.jours] });

  // Date ISO (stockée) → valeur pour un champ <input type="datetime-local">
  function versChampDate(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); // passe en heure locale
    return d.toISOString().slice(0, 16);                    // "2026-11-23T20:15"
  }
  // ... et l'inverse
  function depuisChampDate(valeur) {
    return valeur ? new Date(valeur).toISOString() : null;
  }

  // Affiche une date de façon lisible : "aujourd'hui 14:00", "demain 9:00", "lun. 2 déc. 10:00"
  function dateLisible(iso) {
    const d = new Date(iso);
    const heure = TDA.outils.heureFr(d);
    const aujourdhui = new Date(); aujourdhui.setHours(0, 0, 0, 0);
    const jour = new Date(d); jour.setHours(0, 0, 0, 0);
    const ecart = Math.round((jour - aujourdhui) / JOUR_MS);
    if (ecart === 0) return "aujourd'hui " + heure;
    if (ecart === 1) return 'demain ' + heure;
    if (ecart === -1) return 'hier ' + heure;
    return d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }) + ' ' + heure;
  }

  // 20 → "20 min", 80 → "1 h 20", 160 → "2 h 40"
  function dureeLisible(minutes) {
    if (minutes < 60) return minutes + ' min';
    const h = Math.floor(minutes / 60), m = minutes % 60;
    return h + ' h' + (m ? ' ' + String(m).padStart(2, '0') : '');
  }

  // Les repères d'échéance en un clic : "Aujourd'hui", "Cette semaine"...
  function dateHorizon(id) {
    const d = new Date();
    const versDimanche = (7 - d.getDay()) % 7;             // jours jusqu'à dimanche
    switch (id) {
      case 'aujourdhui': break;
      case 'semaine': d.setDate(d.getDate() + versDimanche); break;
      case 'semaineProchaine': d.setDate(d.getDate() + versDimanche + 7); break;
      case 'mois': d.setMonth(d.getMonth() + 1, 0); break;  // jour 0 du mois suivant = dernier jour
      default: return '';                                    // "Plus tard" = pas d'échéance
    }
    d.setHours(TDA.config.HORIZON_HEURE, 0, 0, 0);
    return versChampDate(d.toISOString());
  }

  function estAujourdhui(iso) {
    return iso && new Date(iso).toDateString() === new Date().toDateString();
  }

  // Message temporaire en bas de l'écran, avec un bouton facultatif ("Annuler").
  let minuteurBandeau;
  function afficherBandeau(message, actionTexte, action) {
    const bandeau = $('bandeau');
    bandeau.innerHTML = '<span>' + proteger(message) + '</span>';
    if (actionTexte) {
      const bouton = document.createElement('button');
      bouton.textContent = actionTexte;
      bouton.onclick = () => { action(); bandeau.hidden = true; };
      bandeau.appendChild(bouton);
    }
    bandeau.hidden = false;
    clearTimeout(minuteurBandeau);
    minuteurBandeau = setTimeout(() => { bandeau.hidden = true; }, TDA.config.BANDEAU_DUREE_MS);
  }

  function sauverEtAfficher() {
    TDA.stockage.ecrireTaches(etat.taches);
    TDA.natif.planifier(etat.taches);        // reprogramme les rappels sur le téléphone
    TDA.ecranListe.afficher();
  }

  function trouverTache(id) {
    return etat.taches.find(t => t.id === id);
  }

  /* ------------------------------------------------------------------
     3 bis. L'ONGLET AGENDA ET LE SUIVI DU CYCLE
     (les calculs sont dans agenda.js et cycle.js ; ici, l'écran et les clics)
     ------------------------------------------------------------------ */

  const aujourdhuiTexte = TDA.outils.aujourdhuiTexte;

  /* ------------------------------------------------------------------
     6. LES RÉGLAGES (moments de vie, notifications, sauvegarde)
     ------------------------------------------------------------------ */

  const NOMS_JOURS = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
  const ORDRE_JOURS = [1, 2, 3, 4, 5, 6, 0]; // on affiche du lundi au dimanche

  // "3 tâches", "1 tâche"
  function pluriel(nombre, mot) {
    return nombre + ' ' + mot + (nombre > 1 ? 's' : '');
  }

  // Ouvre la fenêtre de confirmation et "promet" true (Confirmer) ou false (Annuler).
  // S'utilise ainsi : demanderConfirmation(...).then(ok => { if (ok) ... });
  function demanderConfirmation(titre, texte, texteBouton) {
    $('titre-confirmation').textContent = titre;
    $('texte-confirmation').textContent = texte;
    $('bouton-confirmation-oui').textContent = texteBouton;
    const dialogue = $('dialogue-confirmation');
    return new Promise(resoudre => {
      const repondre = (reponse) => { dialogue.close(); resoudre(reponse); };
      $('bouton-confirmation-oui').onclick = () => repondre(true);
      $('bouton-confirmation-non').onclick = () => repondre(false);
      dialogue.oncancel = () => resoudre(false); // touche "retour" / Échap
      dialogue.showModal();
    });
  }

  return { $, HEURE_MS, JOUR_MS, MINUTE_MS, NOMS_JOURS, ORDRE_JOURS, afficherBandeau, aujourdhuiTexte, borner, copiePlage, dateHorizon, dateLisible, demanderConfirmation, depuisChampDate, dureeLisible, estAujourdhui, etat, nouvelId, pluriel, proteger, sauverEtAfficher, trouverTache, versChampDate };
})();
