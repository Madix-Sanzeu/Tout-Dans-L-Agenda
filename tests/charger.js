/* =====================================================================
   charger.js — CHARGE LES FICHIERS DE L'APPLI DANS NODE, POUR LES TESTS
   ---------------------------------------------------------------------
   Les fichiers de js/ sont des scripts « classiques » prévus pour le
   navigateur (ils remplissent window.TDA). Ici on les exécute dans une
   petite « bulle » (module vm de Node) avec :
   - une HORLOGE FIGÉE : new Date() et Date.now() renvoient toujours
     l'instant choisi, pour que les résultats soient identiques à chaque
     lancement ;
   - un faux "document" minimal (seulement ce dont les calculs ont besoin).
   Utilisation : const TDA = charger('2026-11-30T10:00:00');
   ===================================================================== */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

// Les fichiers de calcul, dans l'ordre de index.html (sans l'affichage).
const FICHIERS = ['config', 'outils', 'vacances', 'moments', 'priorite', 'recurrence', 'rappels', 'cycle', 'agenda', 'modeles', 'programme', 'adaptation'];

function charger(maintenantTexte) {
  const MAINTENANT = new Date(maintenantTexte).getTime();
  const VraieDate = Date;
  // Une Date dont « maintenant » est figé ; tout le reste est la vraie Date.
  class DateFigee extends VraieDate {
    constructor(...args) { if (args.length) super(...args); else super(MAINTENANT); }
    static now() { return MAINTENANT; }
  }
  const echapper = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const bulle = {
    Date: DateFigee, console, Intl, Math, JSON,
    document: {
      createElement: () => { let t = ''; return { set textContent(v) { t = v; }, get innerHTML() { return echapper(t); } }; }
    }
  };
  bulle.window = bulle;
  vm.createContext(bulle);
  for (const nom of FICHIERS) {
    const fichier = path.join(__dirname, '..', 'js', nom + '.js');
    if (!fs.existsSync(fichier)) continue; // ex. outils.js avant sa création
    vm.runInContext(fs.readFileSync(fichier, 'utf8'), bulle, { filename: fichier });
  }
  return bulle.TDA;
}

module.exports = { charger };
