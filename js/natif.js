/* =====================================================================
   natif.js — QUAND TDA TOURNE COMME UNE VRAIE APPLI ANDROID
   ---------------------------------------------------------------------
   L'appli est écrite en HTML, CSS et JS, puis emballée dans une VRAIE
   APPLI ANDROID par "Capacitor" (voir capacitor.config.json et
   DEPLOIEMENT.md). Ce fichier est le seul à parler à Android.
   (Il n'y a plus de version web : si on ouvre index.html dans un
   navigateur pour faire un essai, ces fonctions ne font simplement rien.)

   Les rappels n'utilisent ni Internet ni serveur : on demande directement
   à ANDROID de déclencher chaque rappel à l'heure prévue, comme une
   alarme ("notifications locales"). → Ça marche appli fermée, sans réseau.

   Capacitor met ses outils à disposition dans window.Capacitor.Plugins :
   - LocalNotifications : programmer / annuler des notifications
   - Filesystem + Share : écrire un fichier et ouvrir le menu "Partager"
     (pour le bouton "Sauvegarder")

   Et deux petits outils "maison", écrits en Java dans
   android-ressources/java/ (voir GUIDE.md) :
   - WidgetTDA : met à jour le widget d'écran d'accueil ;
   - VerrouTDA : demande l'empreinte (verrouillage de l'appli) ;
   - ReglagesTDA : ouvre les réglages de notifications de l'appli ;
   - TacheDuMomentTDA : la notification « tâche du moment », vivante
     même appli fermée (et le widget à jour).
   ===================================================================== */

window.TDA = window.TDA || {};

TDA.natif = (function () {

  const CANAL = 'rappels';          // le "canal" Android de nos notifications
  const ID_TEST = 1;                // numéro réservé à la notification de test
  const ID_EN_COURS = 2;            // numéro réservé à la notification « tâche du moment » (affichée par Java)
  const CANAL_EN_COURS = 'en-cours'; // son canal à elle (voir preparerCanaux)
  // Les « types de boutons » des notifications (voir preparerBoutons) :
  const BOUTONS_A_FAIRE = 'tda-a-faire';     // ▶️ Je commence + ✅ C'est fait (sous les rappels)
  // Le logo en couleur affiché dans chaque notification (image
  // android-ressources/notification/drawable-nodpi/ic_notif_logo.png).
  // La petite icône blanche de la barre du haut, elle, est réglée dans
  // capacitor.config.json (smallIcon).
  const GRANDE_ICONE = 'ic_notif_logo';
  let minuteur = null;

  // Sommes-nous dans l'appli Android (et pas dans un navigateur, pour un essai) ?
  function estNatif() {
    return Boolean(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  }

  const plugins = () => window.Capacitor.Plugins;
  const LN = () => plugins().LocalNotifications;

  // Nos outils "maison" (Java) : on les "déclare" une seule fois à Capacitor.
  // Dans l'APK, la fonction `registerPlugin` n'existe pas (elle vient d'un
  // paquet JavaScript qu'on n'utilise pas). Deux autres chemins marchent :
  //  1) Capacitor.Plugins.NomDeLOutil, rempli par Android au démarrage ;
  //  2) sinon, Capacitor.nativePromise(outil, méthode, options) : l'appel
  //     direct au "pont" entre le JavaScript et Android.
  function maison(nom) {
    const C = window.Capacitor;
    if (C.Plugins && C.Plugins[nom]) return C.Plugins[nom];
    if (typeof C.nativePromise === 'function') {
      // Un "faux objet" : maison('X').methode(options) devient nativePromise('X', 'methode', options)
      return new Proxy({}, { get: (_, methode) => (options) => C.nativePromise(nom, methode, options || {}) });
    }
    if (typeof C.registerPlugin === 'function') return C.registerPlugin(nom);
    throw new Error('outil Android « ' + nom + ' » introuvable');
  }

  // Android veut des numéros entiers pour identifier les notifications.
  // On transforme l'identifiant texte ("lq3k9x-a8f2c~2") en nombre (toujours le même).
  function numero(texte) {
    let h = 0;
    for (let i = 0; i < texte.length; i++) h = (h * 31 + texte.charCodeAt(i)) | 0;
    return Math.abs(h) % 2000000000 + 3;   // jamais 1 ni 2 (réservés : test, tâche du moment)
  }

  // Les notifications sont-elles autorisées par Android ? ('granted' = oui)
  async function permission() {
    const r = await LN().checkPermissions();
    return r.display;
  }

  // Les canaux de notification :
  // - « Rappels » : son, vibration, importance haute (s'affiche en haut de l'écran) ;
  // - « Tâche du moment » : la notification fixe, importance haute aussi
  //   (pour rester en haut de la liste), sans vibration, et contenu caché
  //   sur l'écran verrouillé (visibility 0 = « privé »). Elle ne sonne
  //   qu'à sa première apparition : ensuite Java la MET À JOUR (même numéro)
  //   sans re-sonner (setOnlyAlertOnce), et la fait revenir en silence
  //   après un balayage (TacheDuMomentTDA.java).
  async function preparerCanaux() {
    try {
      await LN().createChannel({
        id: CANAL, name: 'Rappels', description: 'Les rappels de tes tâches',
        importance: 5, visibility: 1, vibration: true
      });
      await LN().createChannel({
        id: CANAL_EN_COURS, name: 'Tâche du moment', description: 'La tâche en cours, toujours sous la main',
        importance: 4, visibility: 0, vibration: false
      });
    } catch (e) { /* Android trop ancien : le canal par défaut suffit */ }
  }

  // Les boutons sous les anciens RAPPELS du plugin (avant tda-v51 ; gardés
  // pour ceux encore affichés au moment de la mise à jour). Appuyer sur un de ces boutons OUVRE l'appli,
  // qui fait l'action (voir ecouterActions) : c'est ainsi que marche le plugin.
  // (Les boutons de la notification « tâche du moment », eux, sont gérés
  // par Java et n'ouvrent pas l'appli : voir majTacheDuMoment.)
  async function preparerBoutons() {
    const T = TDA.config.EN_COURS;
    try {
      await LN().registerActionTypes({ types: [
        { id: BOUTONS_A_FAIRE, actions: [{ id: 'commencer', title: T.BOUTON_COMMENCER }, { id: 'faire', title: T.BOUTON_FAIT }] }
      ] });
    } catch (e) { console.warn('Boutons des notifications :', e); }
  }

  // Canaux + boutons, une seule fois par lancement (les deux fonctions ne
  // « ratent » jamais : elles attrapent leurs propres erreurs).
  let preparation = null;
  function preparer() {
    if (!preparation) preparation = preparerCanaux().then(preparerBoutons);
    return preparation;
  }

  // Les rappels "à la minute près" sont-ils autorisés ? (Android 12 et plus)
  // Sinon Android peut les décaler de quelques minutes pour économiser la batterie.
  async function alarmesExactes() {
    if (!estNatif()) return true;
    try {
      const r = await LN().checkExactNotificationSetting();
      return r.exact_alarm === 'granted';
    } catch (e) { return true; }   // fonction absente = pas de restriction
  }

  async function ouvrirReglageAlarmesExactes() {
    try { await LN().changeExactNotificationSetting(); } catch (e) { /* rien à faire */ }
  }

  // PROGRAMMER : on efface toutes les notifications programmées par le
  // plugin, puis on reprogramme celles qui restent À PART : les questions
  // du cycle et le rappel de la semaine de l'onglet 🤝.
  // Les rappels des TÂCHES (« Dans 15 min », « C'est l'heure ! »…) ne sont
  // plus programmés ici depuis tda-v51 : ils font partie du programme de la
  // notification « tâche du moment » (programme.js → TacheDuMomentTDA.java),
  // pour qu'il n'y ait qu'UNE notification à la fois (demande de Max, 09/12).
  async function planifierMaintenant(taches) {
    if ((await permission()) !== 'granted') return { ok: false, raison: 'permission' };
    const attente = await LN().getPending();
    // On garde la notification de test et la notification fixe « tâche du moment »
    const aAnnuler = attente.notifications.filter(n => n.id !== ID_TEST && n.id !== ID_EN_COURS);
    if (aAnnuler.length) {
      await LN().cancel({ notifications: aAnnuler.map(n => ({ id: n.id })) });
    }
    // (Le nombre de rappels des tâches, pour ⚙️ : ils sont joués par Java.)
    const liste = TDA.rappels.aVenir(taches, TDA.stockage.lireMoments(), new Date(), TDA.stockage.lireVacances());
    const notifications = [];
    // Suivi du cycle (option) : les questions « Es-tu dans cette phase ? ».
    // Texte DISCRET (écran verrouillé) : jamais le mot « règles » ni la phase.
    const C = TDA.config.CYCLE;
    TDA.cycle.notificationsAVenir(TDA.stockage.lireCycle())
      .filter(q => new Date(q.quand) > new Date())
      .forEach(q => notifications.push({
        id: numero('cycle|' + q.cle), title: C.NOTIF_TITRE, body: C.NOTIF_TEXTE,
        channelId: CANAL, largeIcon: GRANDE_ICONE, schedule: { at: new Date(q.quand), allowWhileIdle: true },
        extra: { cycle: true }
      }));
    // L'onglet 🤝 « Ensemble » : le rappel de chaque semaine (s'il y a
    // des tâches dans l'onglet). Texte DISCRET : le nombre, jamais les titres.
    const A = TDA.config.ADAPTATION;
    TDA.adaptation.rappelsAVenir(taches, TDA.stockage.lireReglages(), new Date(), TDA.stockage.lireVacances())
      .forEach(r => notifications.push({
        id: numero('aide|' + r.quand), title: A.NOTIF_AIDE_TITRE, body: TDA.adaptation.texteRappel(r.nombre),
        channelId: CANAL, largeIcon: GRANDE_ICONE, schedule: { at: new Date(r.quand), allowWhileIdle: true },
        extra: { aide: true }
      }));
    if (notifications.length) await LN().schedule({ notifications });
    return { ok: true, nombre: liste.length };
  }

  // Le texte d'une erreur d'Android, pour l'afficher dans ⚙️ (« Dernière
  // vérification ») : sans lui, un rappel qui ne part pas reste un mystère.
  // Les erreurs du plugin de notifications ont souvent un code (ex. « OS-PLUG-LNOT-0008 »).
  function raisonErreur(e) {
    if (!e) return '';
    return [e.code, e.message].filter(Boolean).join(' : ');
  }

  // Appelé à chaque modification des tâches : on attend 1 s pour regrouper.
  // En cas d'échec, on le note pour ⚙️ (sinon personne ne le verrait).
  function planifier(taches) {
    if (!estNatif()) return;          // essai dans un navigateur : rien à programmer
    clearTimeout(minuteur);
    minuteur = setTimeout(() => planifierMaintenant(taches).catch(e => {
      console.warn('Rappels natifs :', e);
      TDA.stockage.ecrireVerifRappels({ quand: new Date().toISOString(), ok: false,
        message: 'Problème pendant la programmation (' + raisonErreur(e) + ')' });
    }), 1000);
  }

  // Au démarrage et au retour dans l'appli : les rappels peuvent-ils sonner ?
  // Renvoie, pour le GARDE-FOU d'app.js (bandeau « Tes rappels sont coupés ») :
  //   'ok'      : rappels programmés sur le téléphone
  //   'coupe'   : Android refuse les notifications (il faut les réactiver)
  //   'inactif' : essai dans un navigateur (rien à vérifier)
  // Le résultat est noté pour être affiché dans ⚙️.
  async function verifier(taches) {
    if (!estNatif()) return 'inactif';
    let resultat = 'erreur', raison = '';
    try {
      await preparer();
      const r = await planifierMaintenant(taches);
      resultat = r.ok ? 'ok' : 'coupe';
    } catch (e) {
      console.warn('Vérification des rappels :', e);
      raison = raisonErreur(e);
    }
    const messages = { ok: 'Rappels programmés sur le téléphone', coupe: 'Notifications refusées par le téléphone',
                       erreur: 'Problème pendant la programmation' + (raison ? ' (' + raison + ')' : '') };
    TDA.stockage.ecrireVerifRappels({ quand: new Date().toISOString(), ok: resultat === 'ok', message: messages[resultat] });
    return resultat;
  }

  // RÉACTIVER (bouton du garde-fou). Android affiche sa demande d'autorisation…
  // sauf si la personne a déjà refusé : il ne la montre alors plus jamais.
  // Dans ce cas, on ouvre directement la page « Notifications » de l'appli
  // dans les réglages du téléphone, et on renvoie 'reglages'. Au retour dans
  // l'appli, app.js revérifie tout seul (verifierRappels).
  // Renvoie 'ok' (rappels réactivés) ou 'reglages' (réglages ouverts).
  async function reactiver(taches) {
    const r = await LN().requestPermissions();
    if (r.display !== 'granted') {
      await maison('ReglagesTDA').ouvrirNotifications();
      return 'reglages';
    }
    await preparer();
    await planifierMaintenant(taches);
    TDA.stockage.ecrireVerifRappels({ quand: new Date().toISOString(), ok: true, message: 'Rappels réactivés' });
    return 'ok';
  }

  // Les rappels qu'Android garde en attente (pour ⚙️) : leur nombre et le
  // plus proche. On ne compte pas la notification de test.
  async function rappelsEnAttente() {
    const attente = (await LN().getPending()).notifications.filter(n => n.id !== ID_TEST);
    const quand = n => new Date(n.schedule && n.schedule.at ? n.schedule.at : 0);
    const tries = attente.slice().sort((a, b) => quand(a) - quand(b));
    const prochain = tries.length ? { quand: quand(tries[0]).toISOString(), titre: tries[0].title || '' } : null;
    return { nombre: attente.length, prochain };
  }

  // TEST : une notification dans quelques secondes (TEST_NOTIFICATION_SECONDES ; fermez l'appli pour vérifier).
  async function tester() {
    const quand = new Date(Date.now() + TDA.config.TEST_NOTIFICATION_SECONDES * 1000);
    await LN().schedule({
      notifications: [{
        id: ID_TEST, title: '⏰ Test : les rappels fonctionnent 🎉', body: 'Même appli fermée.',
        channelId: CANAL, largeIcon: GRANDE_ICONE, schedule: { at: quand, allowWhileIdle: true }
      }]
    });
  }

  // SAUVEGARDER : écrit le fichier puis ouvre le menu "Partager" d'Android
  // (Drive, e-mail, WhatsApp…), car le téléchargement web ne marche pas ici.
  async function partagerFichier(nomFichier, texte) {
    const { Filesystem, Share } = plugins();
    const ecrit = await Filesystem.writeFile({
      path: nomFichier, data: texte, directory: 'CACHE', encoding: 'utf8'
    });
    await Share.share({ title: 'Sauvegarde ' + TDA.config.NOM, files: [ecrit.uri] });
  }

  // PARTAGER UN TEXTE (ex. prévenir quelqu'un pour une tâche de l'onglet 🤝) :
  // ouvre le menu « Partager » d'Android (SMS, WhatsApp, e-mail…). C'est la
  // personne qui choisit à qui l'envoyer : l'appli n'envoie jamais rien seule.
  // Renvoie false dans un navigateur (pas de menu Partager).
  async function partagerTexte(texte) {
    if (!estNatif()) return false;
    await plugins().Share.share({ text: texte });
    return true;
  }

  /* ---------- Le widget d'écran d'accueil ----------
     On lui donne le NOMBRE de tâches à faire maintenant et l'AGENDA
     des 3 prochains jours (voir agenda.js, pourWidget) : des heures,
     et les titres sauf si la personne les a masqués dans ⚙️ (visibles par défaut).
     L'agenda part en texte JSON : [{ quand: millisecondes, titre: '…' ou null }].
     Les priorités aussi (carte « 🎯 À faire ») : [{ emoji, nom, titre }].
     Le widget (Java) retire lui-même les heures passées. */
  let dernierEnvoi = null;
  function majWidget(nombre, agenda = [], priorites = []) {
    const agendaTexte = JSON.stringify(agenda);
    const prioritesTexte = JSON.stringify(priorites);
    const envoi = nombre + '|' + agendaTexte + '|' + prioritesTexte;
    if (!estNatif() || envoi === dernierEnvoi) return;   // rien de neuf : on n'embête pas Android
    dernierEnvoi = envoi;
    // Un souci de widget ne doit JAMAIS empêcher l'appli de s'afficher :
    // d'où le try/catch (erreur immédiate) ET le .catch (erreur plus tard).
    try {
      maison('WidgetTDA').mettreAJour({ nombre, nom: TDA.config.NOM, agenda: agendaTexte, priorites: prioritesTexte })
        .catch(e => { dernierEnvoi = null; souciWidget = e && e.message; console.warn('Widget :', e); });
    } catch (e) {
      dernierEnvoi = null;
      souciWidget = e && e.message;
      console.warn('Widget :', e);
    }
  }

  // Diagnostic du widget (page 🛠 Développement, depuis tda-v53) : nombre de
  // widgets posés, dernier dessin réussi et dernier souci noté par Java
  // (WidgetTDA), et le dernier refus vu côté appli ("souciAppli").
  let souciWidget = null;
  async function diagnosticWidget() {
    const d = await maison('WidgetTDA').diagnostic();
    return { ...d, souciAppli: souciWidget };
  }

  /* ---------- La notification « tâche du moment » (et le widget), appli fermée ----------
     Depuis tda-v45, c'est l'outil Java TacheDuMomentTDA qui l'affiche
     (android-ressources/java) : l'appli lui envoie le PROGRAMME calculé
     d'avance (js/programme.js), et Java affiche la bonne tâche au bon
     moment, même appli fermée ; il la fait revenir si elle est balayée
     (délai choisi dans ⚙️) ; ses boutons « Je commence » / « C'est fait »
     marchent SANS ouvrir l'appli (Java les note dans une file d'attente,
     que l'appli applique à sa prochaine ouverture : lireActionsNotification).
     Les RAPPELS des tâches passent aussi par cette notification (une seule
     à la fois) : Java les affiche à leur heure (ils sonnent), puis la tâche
     du moment revient après retourRappelSecondes.
     envoi = { actif, retourSecondes, retourRappelSecondes, afficherTitres,
               programme: { etapes, titres, rappels, aFaire } }. */
  let dernierProgramme = null;
  let actionsJusqua = 0;   // les appuis de bouton déjà appliqués aux tâches (voir lireActionsNotification)
  function majTacheDuMoment(envoi) {
    if (!estNatif()) return;
    const C = TDA.config;
    const casesInfos = {};
    Object.keys(C.QUADRANTS).forEach(q => { casesInfos[q] = { emoji: C.QUADRANTS[q].emoji, nom: C.QUADRANTS[q].nom }; });
    const { etapes, titres } = envoi.programme;
    const complet = {
      actif: envoi.actif, retourSecondes: envoi.retourSecondes, etapes, titres,
      retourRappelSecondes: envoi.retourRappelSecondes, afficherTitres: envoi.afficherTitres,
      rappels: envoi.programme.rappels, aFaire: envoi.programme.aFaire,
      textes: C.EN_COURS, cases: casesInfos, priorites: C.AGENDA.WIDGET_PRIORITES,
      // Pour que Java retire les rappels déjà affichés d'une tâche cochée :
      // leurs numéros se terminent par ces « suffixes » (voir rappels.js)
      suffixesRappels: C.PRE_RAPPELS_MINUTES.map(m => '@' + m).concat(['@echeance'])
    };
    // On ne renvoie pas un programme identique (seule l'heure de la 1ʳᵉ étape change à chaque fois)
    const cle = JSON.stringify({ ...complet, etapes: etapes.map((e, i) => (i ? e : { ...e, des: 0 })) }) + '|' + actionsJusqua;
    if (cle === dernierProgramme) return;
    dernierProgramme = cle;
    preparer()
      .then(() => maison('TacheDuMomentTDA').programmer({ programme: JSON.stringify(complet), actionsJusqua }))
      .catch(e => { dernierProgramme = null; souciWidget = 'tâche du moment : ' + (e && e.message); console.warn('Tâche du moment :', e); });
  }

  // Les boutons appuyés sur la notification « tâche du moment » appli
  // fermée : [{ action: 'commencer' | 'faire', id, titre, quand (ms) }].
  // L'appli les applique aux tâches ; au prochain envoi du programme, Java
  // les retire de sa file (actionsJusqua). Renvoie [] hors de l'appli Android.
  async function lireActionsNotification() {
    if (!estNatif()) return [];
    try {
      const r = await maison('TacheDuMomentTDA').lireActions();
      const actions = JSON.parse(r.actions || '[]').filter(a => a.quand > actionsJusqua);
      actions.forEach(a => { actionsJusqua = Math.max(actionsJusqua, a.quand); });
      return actions;
    } catch (e) {
      console.warn('Boutons de la notification :', e);
      return [];
    }
  }

  // Quand on appuie sur un bouton d'une notification (« commencer » ou
  // « faire ») : Android ouvre l'appli, puis le plugin nous prévient.
  // Si l'appli était fermée, le plugin garde l'appui en mémoire et nous le
  // donne dès qu'on l'écoute (au démarrage). Un simple toucher sur la
  // notification (actionId 'tap') ouvre juste l'appli (sauf le rappel de
  // l'onglet 🤝, qui ouvre cet onglet : action 'ouvrir-aide').
  function ecouterActions(quandAction) {
    if (!estNatif()) return;
    LN().addListener('localNotificationActionPerformed', e => {
      const extra = (e.notification && e.notification.extra) || {};
      if (extra.tacheId && e.actionId !== 'tap') quandAction(e.actionId, extra.tacheId);
      // Toucher le rappel de la semaine de l'onglet 🤝 : on ouvre cet onglet.
      if (extra.aide) quandAction('ouvrir-aide');
    });
  }

  /* ---------- Empreinte (verrouillage, voir verrou.js) ---------- */
  // Renvoie { disponible: true/false, code } ; le code dit POURQUOI ce n'est
  // pas possible (codes d'Android, traduits dans verrou.js).
  async function biometrieDisponible() {
    return maison('VerrouTDA').disponible();
  }

  // Renvoie { ok: true } si c'est bien la personne ; { ok: false } si elle
  // annule ou choisit « Utiliser mon code ».
  async function authentifier(titre) {
    return maison('VerrouTDA').authentifier({ titre, boutonCode: 'Utiliser mon code' });
  }

  return { estNatif, majWidget, diagnosticWidget, majTacheDuMoment, lireActionsNotification, ecouterActions, biometrieDisponible, authentifier, planifier, verifier, reactiver, tester, rappelsEnAttente,
           alarmesExactes, ouvrirReglageAlarmesExactes, partagerFichier, partagerTexte };
})();
