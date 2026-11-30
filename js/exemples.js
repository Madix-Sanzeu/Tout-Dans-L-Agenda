/* =====================================================================
   exemples.js — LES TÂCHES D'EXEMPLE
   ---------------------------------------------------------------------
   Le bouton « 👀 Voir un exemple » (liste vide) remplit l'appli avec
   quelques tâches pour la présenter sans tout saisir.
   ===================================================================== */

window.TDA = window.TDA || {};

TDA.exemples = (function () {

  // Le socle commun (état, raccourcis, petits outils d'affichage) : voir ecran-commun.js
  const { $, HEURE_MS, afficherBandeau, etat, nouvelId, sauverEtAfficher } = TDA.ecran;


  // Des tâches d'exemple, pour présenter l'appli sans tout saisir.
  function chargerExemple() {
    const dans = (heures) => new Date(Date.now() + heures * HEURE_MS).toISOString();
    const base = { rappelEnvoye: false, faiteLe: null, reporteJusqua: null };
    etat.taches = [
      { ...base, id: nouvelId(), titre: 'Envoyer le dossier de la CAF', etiquettes: ['important'], moment: 'partout',
        echeance: dans(20), duree: 30, rappel: dans(1), creeLe: dans(-72),
        etapes: [{ texte: 'Retrouver le dernier avis d\'imposition', fait: true },
                 { texte: 'Scanner les 3 justificatifs', fait: false },
                 { texte: 'Remplir le formulaire en ligne', fait: false },
                 { texte: 'Envoyer et noter le numéro de dossier', fait: false }] },
      { ...base, id: nouvelId(), titre: 'Préparer la présentation de lundi', etiquettes: ['important'], moment: 'travail',
        echeance: dans(24 * 6), duree: 120, rappel: dans(18), creeLe: dans(-30), etapes: [] },
      { ...base, id: nouvelId(), titre: 'Rappeler le plombier', etiquettes: ['urgent'], moment: 'partout',
        echeance: null, duree: 5, rappel: dans(2), creeLe: dans(-2), etapes: [] },
      { ...base, id: nouvelId(), titre: 'Choisir un cadeau pour Léa', etiquettes: ['important', 'agreable'], moment: 'perso',
        echeance: dans(24 * 12), duree: 30, rappel: dans(26), creeLe: dans(-5), etapes: [] },
      { ...base, id: nouvelId(), titre: 'Trier les photos du téléphone', etiquettes: ['agreable'], moment: 'perso',
        echeance: null, duree: 60, rappel: dans(48), creeLe: dans(-200), etapes: [] },
      { ...base, id: nouvelId(), titre: 'Répondre au mail du club de sport', etiquettes: [], moment: 'partout',
        echeance: dans(30), duree: 10, rappel: dans(3), creeLe: dans(-1), etapes: [] }
    ];
    // Deux tâches récurrentes : un médicament chaque matin, un anniversaire chaque année.
    const demain8h = new Date(); demain8h.setDate(demain8h.getDate() + 1); demain8h.setHours(8, 0, 0, 0);
    const anniv = new Date(); anniv.setDate(anniv.getDate() + 20); anniv.setHours(9, 0, 0, 0);
    etat.taches.push(
      { ...base, id: nouvelId(), titre: 'Prendre le traitement du matin', etiquettes: ['important'], moment: 'partout',
        echeance: null, duree: 5, rappel: demain8h.toISOString(), creeLe: dans(-100), etapes: [],
        recurrence: { unite: 'jour', intervalle: 1, jours: [], ancre: demain8h.toISOString() } },
      { ...base, id: nouvelId(), titre: 'Souhaiter l\'anniversaire de Léa', etiquettes: ['important', 'agreable'], moment: 'perso',
        echeance: null, duree: 5, rappel: anniv.toISOString(), creeLe: dans(-100), etapes: [],
        recurrence: { unite: 'an', intervalle: 1, jours: [], ancre: anniv.toISOString() } }
    );
    etat.voirTout = true;
    $('voir-tout').checked = true;
    sauverEtAfficher();
    afficherBandeau('Exemple chargé (8 tâches, dont 2 récurrentes). « Tous les moments » est activé.');
  }

  return { chargerExemple };
})();
