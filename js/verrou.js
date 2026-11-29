/* =====================================================================
   verrou.js — VERROUILLER L'APPLI AVEC UN CODE (option des réglages)
   ---------------------------------------------------------------------
   But : que personne d'autre ne voie les tâches, même avec le téléphone
   déverrouillé entre les mains.

   - Le CODE est propre à l'appli (4 à 6 chiffres) : la personne peut
     prêter son téléphone ET son code de téléphone sans risque.
   - Raccourci FACULTATIF : l'empreinte ou le visage (appli Android
     seulement, via js/natif.js). Le code reste toujours possible.
   - On ne range JAMAIS le code lui-même, seulement son "empreinte"
     (calcul PBKDF2 : à sens unique, on ne peut pas revenir au code).
     Pour vérifier, on refait le calcul avec ce que la personne tape et
     on compare les deux empreintes.
   - On reverrouille quand on revient dans l'appli après au moins
     TDA.config.VERROU_APRES_MINUTES d'absence (pas à chaque partage).
   - Trop d'erreurs de code : on fait patienter, de plus en plus longtemps
     (compteur rangé : fermer l'appli ne le remet pas à zéro).

   Si le code est oublié (et sans empreinte / visage), il n'y a pas de
   "porte de derrière" : il faut réinstaller l'appli (tâches perdues sauf
   sauvegarde). C'est expliqué au moment de choisir le code.
   ===================================================================== */

window.TDA = window.TDA || {};

TDA.verrou = (function () {

  const $ = id => document.getElementById(id);
  const ITERATIONS = 150000;      // nombre de tours du calcul : rend les essais "à la chaîne" très lents
  const ESSAIS_LIBRES = 5;        // erreurs permises avant de devoir patienter

  let cacheLe = null;             // quand l'appli est passée en arrière-plan
  let biometrieEnCours = false;   // pendant la demande d'empreinte, l'appli "disparaît" un instant

  /* ---------- Les calculs ---------- */

  // Octets → texte hexadécimal ("3fa9…"), pour pouvoir les ranger.
  const enHexa = octets => Array.from(octets, o => o.toString(16).padStart(2, '0')).join('');
  const depuisHexa = texte => new Uint8Array(texte.match(/../g).map(h => parseInt(h, 16)));

  // L'empreinte d'un code : PBKDF2 (outil de chiffrement intégré au navigateur).
  // Le "sel" (des octets au hasard, différents pour chaque personne) empêche
  // d'utiliser des tables d'empreintes toutes faites.
  async function empreinte(code, selHexa, iterations) {
    const cle = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', hash: 'SHA-256', salt: depuisHexa(selHexa), iterations }, cle, 256);
    return enHexa(new Uint8Array(bits));
  }

  async function fabriquerCode(code) {
    const sel = enHexa(crypto.getRandomValues(new Uint8Array(16)));
    return { sel, iterations: ITERATIONS, empreinte: await empreinte(code, sel, ITERATIONS) };
  }

  async function codeCorrect(code) {
    const c = TDA.stockage.lireVerrou().code;
    return (await empreinte(code, c.sel, c.iterations)) === c.empreinte;
  }

  const codeValide = code => /^\d{4,6}$/.test(code);

  /* ---------- L'état ---------- */

  function estActif() {
    const v = TDA.stockage.lireVerrou();
    return Boolean(v && v.code);
  }

  function biometrieActive() {
    const v = TDA.stockage.lireVerrou();
    return Boolean(v && v.biometrie) && TDA.natif.estNatif();
  }

  // Le téléphone a-t-il une empreinte ou un visage enregistré ? (Android seulement)
  async function biometriePossible() {
    if (!TDA.natif.estNatif()) return false;
    try { return await TDA.natif.biometrieDisponible(); } catch (e) { return false; }
  }

  /* ---------- L'écran de verrouillage ---------- */

  function verrouiller() {
    const ecran = $('ecran-verrou');
    $('champ-code-verrou').value = '';
    $('message-verrou').textContent = '';
    $('bouton-biometrie').hidden = !biometrieActive();
    if (!ecran.open) ecran.showModal();   // ouverte en dernier = au-dessus de tout
    if (biometrieActive()) essayerBiometrie();
    else $('champ-code-verrou').focus();
  }

  function ouvrir() {
    // Bonne ouverture : on remet le compteur d'erreurs à zéro.
    TDA.stockage.ecrireEssaisVerrou({ erreurs: 0, attendreJusqua: 0 });
    $('ecran-verrou').close();
  }

  async function essayerBiometrie() {
    if (biometrieEnCours) return;
    biometrieEnCours = true;
    try {
      const r = await TDA.natif.authentifier('Ouvrir ' + TDA.config.NOM);
      if (r.ok) return ouvrir();
      // Annulé ou « Utiliser mon code » : on laisse taper le code.
      $('champ-code-verrou').focus();
    } catch (e) {
      $('message-verrou').textContent = 'Empreinte / visage indisponible : tapez votre code.';
    } finally {
      biometrieEnCours = false;
      cacheLe = null;   // la fenêtre d'empreinte n'est pas une "absence"
    }
  }

  async function validerCodeEcran(e) {
    e.preventDefault();
    const champ = $('champ-code-verrou');
    // { erreurs, attendreJusqua } : erreurs depuis la dernière bonne ouverture,
    // et heure avant laquelle on ne peut pas réessayer (après trop d'erreurs).
    const essais = TDA.stockage.lireEssaisVerrou();
    const attente = Math.ceil((essais.attendreJusqua - Date.now()) / 1000);
    if (attente > 0) {
      $('message-verrou').textContent = `Trop d'essais : patientez ${attente} s.`;
      return;
    }
    if (await codeCorrect(champ.value)) return ouvrir();
    essais.erreurs++;
    champ.value = '';
    if (essais.erreurs >= ESSAIS_LIBRES) {
      // 30 s, puis 60 s, 120 s… à chaque nouvelle erreur (au plus 1 h)
      const secondes = Math.min(30 * 2 ** (essais.erreurs - ESSAIS_LIBRES), 3600);
      essais.attendreJusqua = Date.now() + secondes * 1000;
      $('message-verrou').textContent = `Code incorrect. Patientez ${secondes} s avant de réessayer.`;
    } else {
      $('message-verrou').textContent = 'Code incorrect.';
    }
    TDA.stockage.ecrireEssaisVerrou(essais);
  }

  // Quand on quitte l'appli puis qu'on revient : reverrouiller si l'absence a duré.
  function surChangementVisibilite() {
    if (!estActif() || biometrieEnCours || $('ecran-verrou').open) return;
    if (document.hidden) { cacheLe = Date.now(); return; }
    const absence = cacheLe ? Date.now() - cacheLe : 0;
    cacheLe = null;
    if (absence >= TDA.config.VERROU_APRES_MINUTES * 60000) verrouiller();
  }

  /* ---------- Choisir le code (réglages) ---------- */

  // Ouvre la fenêtre "Choisissez votre code". Renvoie une promesse :
  // le code fabriqué (empreinte), ou null si la personne annule.
  function demanderNouveauCode() {
    const dialogue = $('dialogue-code');
    $('champ-code-1').value = '';
    $('champ-code-2').value = '';
    $('message-code').textContent = '';
    return new Promise(resoudre => {
      $('formulaire-code').onsubmit = async e => {
        e.preventDefault();
        const c1 = $('champ-code-1').value, c2 = $('champ-code-2').value;
        if (!codeValide(c1)) { $('message-code').textContent = 'Le code doit faire de 4 à 6 chiffres.'; return; }
        if (c1 !== c2) { $('message-code').textContent = 'Les deux codes ne sont pas pareils.'; return; }
        const code = await fabriquerCode(c1);
        dialogue.close();
        resoudre(code);
      };
      $('bouton-annuler-code').onclick = () => { dialogue.close(); resoudre(null); };
      dialogue.oncancel = () => resoudre(null);   // touche "retour"
      dialogue.showModal();
      $('champ-code-1').focus();
    });
  }

  // Activer le verrou. Renvoie true si c'est fait.
  async function activer() {
    const code = await demanderNouveauCode();
    if (!code) return false;
    TDA.stockage.ecrireVerrou({ code, biometrie: false });
    return true;
  }

  async function changerCode() {
    const code = await demanderNouveauCode();
    if (!code) return false;
    const v = TDA.stockage.lireVerrou();
    TDA.stockage.ecrireVerrou({ ...v, code });
    return true;
  }

  function desactiver() {
    TDA.stockage.ecrireVerrou(null);
  }

  // Le raccourci empreinte / visage : on vérifie qu'il marche AVANT de l'activer.
  async function changerBiometrie(actif) {
    const v = TDA.stockage.lireVerrou();
    if (!v) return false;
    if (actif) {
      const r = await TDA.natif.authentifier('Activer l\'empreinte ou le visage');
      if (!r.ok) return false;
    }
    TDA.stockage.ecrireVerrou({ ...v, biometrie: Boolean(actif) });
    return true;
  }

  /* ---------- Au démarrage ---------- */

  function demarrer() {
    $('nom-verrou').textContent = TDA.config.NOM;
    $('formulaire-verrou').addEventListener('submit', validerCodeEcran);
    $('bouton-biometrie').addEventListener('click', essayerBiometrie);
    // La touche "retour" ne doit pas fermer l'écran de verrouillage.
    $('ecran-verrou').addEventListener('cancel', e => e.preventDefault());
    document.addEventListener('visibilitychange', surChangementVisibilite);
    if (estActif()) verrouiller();
  }

  return { demarrer, estActif, biometrieActive, biometriePossible,
           activer, changerCode, desactiver, changerBiometrie };
})();
