/* =====================================================================
   outils.js — LES PETITS OUTILS COMMUNS
   ---------------------------------------------------------------------
   Ce qui servait dans plusieurs fichiers, écrit UNE seule fois ici :
   - les durées en millisecondes (une minute, une heure, un jour) ;
   - la protection du texte avant de l'insérer dans la page ;
   - les jours au format "AAAA-MM-JJ" (agenda, cycle, champs date) ;
   - l'heure affichée à la française ("09:30").
   Aucun accès à l'écran ni au stockage : seulement des calculs.
   À charger juste après config.js (voir index.html).
   ===================================================================== */

window.TDA = window.TDA || {};

TDA.outils = (function () {

  // Les durées en millisecondes (l'unité de temps de JavaScript).
  const MINUTE_MS = 60 * 1000;
  const HEURE_MS = 60 * MINUTE_MS;
  const JOUR_MS = 24 * HEURE_MS;

  // Protège un texte saisi avant de l'insérer dans la page : sinon un titre
  // contenant "<script>" pourrait être interprété comme du code.
  function proteger(texte) {
    return (texte == null ? '' : String(texte)).replace(/[&<>"']/g, c =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // Date → "AAAA-MM-JJ" (le jour en heure locale)
  function texteDuJour(date) {
    const d = new Date(date);
    const deux = n => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + deux(d.getMonth() + 1) + '-' + deux(d.getDate());
  }

  // Aujourd'hui au format "AAAA-MM-JJ"
  const aujourdhuiTexte = () => texteDuJour(new Date());

  // "AAAA-MM-JJ" → Date, à midi : jamais de souci de changement d'heure.
  function versDate(jour) {
    const [a, m, j] = jour.split('-').map(Number);
    return new Date(a, m - 1, j, 12);
  }

  // Date → "09:30"
  const heureFr = d => d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

  return { MINUTE_MS, HEURE_MS, JOUR_MS, proteger, texteDuJour, aujourdhuiTexte, versDate, heureFr };
})();
