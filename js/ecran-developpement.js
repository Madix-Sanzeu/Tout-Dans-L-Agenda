/* =====================================================================
   ecran-developpement.js — LA PAGE « 🛠 DÉVELOPPEMENT » DES RÉGLAGES
   ---------------------------------------------------------------------
   Page réservée aux TESTS (Max, testeurs) : diagnostic des rappels,
   données d'essai, infos techniques. Elle n'existe pas pour l'appli
   elle-même : rien d'autre ne dépend de ce fichier.

   - Cacher : TDA.config.DEVELOPPEMENT = false (config.js).
   - Retirer complètement (version publique) : supprimer ce fichier, sa
     ligne <script> et les blocs « DÉVELOPPEMENT (début) … (fin) » de
     index.html, puis la ligne DEVELOPPEMENT de config.js (DEPLOIEMENT.md).
   ===================================================================== */

window.TDA = window.TDA || {};

TDA.ecranDeveloppement = (function () {

  // Le socle commun (état, raccourcis, petits outils d'affichage) : voir ecran-commun.js
  const { $, MINUTE_MS, afficherBandeau, dateLisible, demanderConfirmation, etat, nouvelId, sauverEtAfficher } = TDA.ecran;

  // Durée avant l'échéance de la tâche « Test » (2 min : laisse le temps de fermer l'appli).
  const TEST_DANS_MINUTES = 2;

  function afficher() {
    afficherRetourRappel();
    afficherVerification();
    afficherRappelsEnAttente();
    afficherInfos();
  }

  // Après un rappel, quand la tâche du moment revient-elle ? (1 min par
  // défaut, choix de Max du 09/12 ; réglable seulement ici.)
  function afficherRetourRappel() {
    const E = TDA.config.EN_COURS;
    $('choix-retour-rappel').innerHTML = E.RETOUR_APRES_RAPPEL
      .map(c => `<option value="${c.id}">${c.nom}${c.id === E.RETOUR_RAPPEL_PAR_DEFAUT ? ' (par défaut)' : ''}</option>`).join('');
    $('choix-retour-rappel').value = etat.reglages.retourRappel || E.RETOUR_RAPPEL_PAR_DEFAUT;
  }

  function changerRetourRappel(e) {
    etat.reglages.retourRappel = e.target.value;
    TDA.stockage.ecrireReglages(etat.reglages);
    TDA.ecranListe.afficher();   // renvoie le programme (et le délai) à Android
  }

  // Résultat de la dernière vérification des rappels : OK (✅) ou le problème (⚠️)
  function afficherVerification() {
    const v = TDA.stockage.lireVerifRappels();
    $('etat-verif-rappels').textContent = v
      ? `${v.ok ? '✅' : '⚠️'} Dernière vérification : ${dateLisible(v.quand)}${v.message ? ' — ' + v.message : ''}`
      : 'Pas encore vérifié.';
  }

  // Les rappels des tâches (joués par la notification unique, depuis
  // tda-v51) et ce qu'ANDROID garde réellement en attente à part (questions
  // du cycle, rappel de l'onglet 🤝), et si l'heure exacte est autorisée.
  // Utile pour comprendre un rappel qui n'arrive pas.
  async function afficherRappelsEnAttente() {
    const zone = $('etat-attente-rappels');
    const rappels = TDA.programme.calculer(etat.taches, etat.moments, true, new Date(), etat.vacances).rappels;
    const lePremier = rappels[0]
      ? ` — prochain : ${dateLisible(new Date(rappels[0].quand).toISOString())} (« ${rappels[0].titre} — ${rappels[0].texte} »)`
      : '';
    const ligneRappels = `📋 Rappels des tâches (notification unique) : ${rappels.length}${lePremier}.`;
    if (!TDA.natif.estNatif()) {
      zone.textContent = ligneRappels + ' Autres notifications en attente : seulement dans l\'appli Android.';
      return;
    }
    try {
      const [attente, exactes] = await Promise.all([TDA.natif.rappelsEnAttente(), TDA.natif.alarmesExactes()]);
      zone.textContent = `${ligneRappels} 📋 À part (cycle, 🤝) en attente sur le téléphone : ${attente.nombre}. `
        + `⏰ À la minute près : ${exactes ? 'oui' : 'non'}.`;
    } catch (e) {
      zone.textContent = '📋 Rappels en attente : impossible de le savoir (' + (e && e.message) + ').';
    }
  }

  // "Envoyer une notification de test" : Android l'affiche après TEST_NOTIFICATION_SECONDES.
  async function testerRappel() {
    const bouton = $('bouton-tester-rappel');
    bouton.disabled = true;
    try {
      await TDA.natif.tester();
      afficherBandeau(`Notification de test programmée : elle arrive dans ${TDA.config.TEST_NOTIFICATION_SECONDES} secondes. Tu peux fermer l'appli.`);
    } catch (e) {
      afficherBandeau('Test impossible : ' + e.message);
    }
    bouton.disabled = false;
    afficher();
  }

  // Une tâche « Test » dont l'échéance tombe dans 2 min : le rappel
  // « C'est l'heure ! » doit sonner, même appli fermée.
  function ajouterTacheTest() {
    const echeance = new Date(Date.now() + TEST_DANS_MINUTES * MINUTE_MS).toISOString();
    etat.taches.push({
      id: nouvelId(), titre: 'Test', etiquettes: [], moment: 'partout', echeance, duree: 5,
      rappel: null, creeLe: new Date().toISOString(), etapes: [],
      rappelEnvoye: false, faiteLe: null, reporteJusqua: null
    });
    sauverEtAfficher();
    afficherBandeau(`Tâche « Test » ajoutée : « C'est l'heure ! » dans ${TEST_DANS_MINUTES} min.`);
    afficher();
  }

  // Les tâches d'exemple REMPLACENT les tâches actuelles : on demande d'abord.
  async function chargerExemples() {
    if (etat.taches.length && !(await demanderConfirmation('Charger les exemples ?',
      'Tes tâches actuelles seront remplacées par les tâches d\'exemple. Pense à sauvegarder avant.', 'Remplacer'))) return;
    TDA.exemples.chargerExemple();
    $('dialogue-reglages').close();
  }

  // Version, appareil, nombre de données, et le début du programme de la
  // notification « tâche du moment » (ce qu'Android va afficher, et quand).
  function afficherInfos() {
    const C = TDA.config;
    const maintenant = new Date();
    const { etapes, titres } = TDA.programme.calculer(etat.taches, etat.moments, true, maintenant, etat.vacances);
    const lignesProgramme = etapes.slice(0, 5).map(e => {
      const premiere = e.enCours || (e.ordre[0] && e.ordre[0][0]);
      return `  ${dateLisible(new Date(e.des).toISOString())} → ${premiere ? titres[premiere] : '(rien)'}${e.enCours ? ' ▶️' : ''}`;
    });
    $('infos-techniques').textContent = [
      `Version : ${C.VERSION}${C.VERSION_APK ? ' (APK ' + C.VERSION_APK + ')' : ''}`,
      `Appli Android : ${TDA.natif.estNatif() ? 'oui' : 'non (navigateur)'}`,
      `Tâches : ${etat.taches.length} (${etat.taches.filter(t => !t.faiteLe).length} à faire) · moments : ${etat.moments.length}`,
      `Réglages : ${JSON.stringify(etat.reglages)}`,
      `Programme « tâche du moment » : ${etapes.length} étape(s) sur ${C.PROGRAMME.HEURES} h`,
      ...lignesProgramme
    ].join('\n');
    ajouterDiagnosticWidget();
  }

  // Le widget vu par Android : posé ? dessiné quand ? dernier souci ?
  // (bug du 12/12 : widget resté vide, voir WidgetTDA.java, dessiner)
  async function ajouterDiagnosticWidget() {
    if (!TDA.natif.estNatif()) return;
    const quand = ms => (ms ? dateLisible(new Date(ms).toISOString()) : 'jamais');
    let lignes;
    try {
      const d = await TDA.natif.diagnosticWidget();
      lignes = [
        `🧩 Widget : ${d.widgets} posé(s) · dernier dessin réussi : ${quand(d.dessineLe)}`,
        d.souci ? `⚠️ Dernier souci du widget (${quand(d.souciLe)}) : ${d.souci}` : '✅ Aucun souci noté pour le widget',
        ...(d.souciAppli ? [`⚠️ Refus vu par l'appli : ${d.souciAppli}`] : [])
      ];
    } catch (e) {
      lignes = [`🧩 Widget : diagnostic impossible (${e && e.message})`];
    }
    $('infos-techniques').textContent += '\n' + lignes.join('\n');
  }

  function brancher() {
    // Version publique : la tuile est simplement retirée.
    if (!TDA.config.DEVELOPPEMENT) {
      $('tuile-developpement').remove();
      $('page-developpement').remove();
      return;
    }
    TDA.ecranReglages.ajouterPage('developpement', afficher);
    $('bouton-tester-rappel').addEventListener('click', testerRappel);
    $('choix-retour-rappel').addEventListener('change', changerRetourRappel);
    $('bouton-dev-tache-test').addEventListener('click', ajouterTacheTest);
    $('bouton-dev-exemples').addEventListener('click', chargerExemples);
  }

  // Branché à part (après app.js) : l'appli ne dépend pas de ce fichier.
  document.addEventListener('DOMContentLoaded', brancher);

  return {};
})();
